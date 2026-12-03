import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { filter, firstValueFrom } from 'rxjs';
import { auth, db } from './firebase';
import { Utente } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  /** undefined = stato non ancora noto, null = non loggato */
  readonly user = signal<User | null | undefined>(undefined);
  readonly ready: Promise<void>;

  /** Profilo in "utenti/{email}": undefined = in caricamento, null = non abilitato */
  readonly profilo = signal<Utente | null | undefined>(undefined);
  readonly isAdmin = computed(() => {
    const p = this.profilo();
    return !!p && p.ruolo === 'admin' && p.attivo !== false;
  });
  private readonly profilo$ = toObservable(this.profilo);

  constructor() {
    this.ready = new Promise((resolve) =>
      onAuthStateChanged(auth, (u) => {
        this.user.set(u);
        resolve();
      }),
    );

    effect((onCleanup) => {
      const email = this.user()?.email?.toLowerCase();
      if (!email) {
        this.profilo.set(this.user() === undefined ? undefined : null);
        return;
      }
      this.profilo.set(undefined);
      const unsub = onSnapshot(
        doc(db, 'utenti', email),
        (snap) => this.profilo.set(snap.exists() ? ({ email, ...snap.data() } as Utente) : null),
        () => this.profilo.set(null),
      );
      onCleanup(unsub);
    });
  }

  /** Attende che il profilo sia stato letto (o risulti assente). */
  profiloCaricato(): Promise<Utente | null> {
    return firstValueFrom(this.profilo$.pipe(filter((p) => p !== undefined)));
  }

  login(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email.trim(), password);
  }

  resetPassword(email: string) {
    return sendPasswordResetEmail(auth, email.trim());
  }

  logout() {
    return signOut(auth);
  }
}

// Nota: inject() va chiamato PRIMA di qualsiasi await (dopo non c'è più il contesto di injection).
export const authGuard: CanActivateFn = async () => {
  const a = inject(AuthService);
  const router = inject(Router);
  await a.ready;
  return a.user() ? true : router.createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = async () => {
  const a = inject(AuthService);
  const router = inject(Router);
  await a.ready;
  return a.user() ? router.createUrlTree(['/']) : true;
};

export const adminGuard: CanActivateFn = async () => {
  const a = inject(AuthService);
  const router = inject(Router);
  await a.ready;
  if (!a.user()) return router.createUrlTree(['/login']);
  await a.profiloCaricato();
  return a.isAdmin() ? true : router.createUrlTree(['/']);
};
