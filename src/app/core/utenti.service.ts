import { effect, inject, Injectable, signal } from '@angular/core';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  inMemoryPersistence,
  initializeAuth,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { firebaseConfig } from '../../environments/firebase.config';
import { AuthService } from './auth.service';
import { auth, db } from './firebase';
import { Ruolo, Utente } from './models';

export interface NuovoUtente {
  email: string;
  nome: string;
  ruolo: Ruolo;
}

/** Esito della creazione, per dare all'amministratore un messaggio chiaro. */
export type EsitoCreazione = 'creato' | 'account-esistente';

@Injectable({ providedIn: 'root' })
export class UtentiService {
  private readonly authSvc = inject(AuthService);
  readonly utenti = signal<Utente[]>([]);
  readonly loading = signal(true);

  constructor() {
    // Solo l'amministratore può leggere l'elenco completo.
    effect((onCleanup) => {
      if (!this.authSvc.isAdmin()) {
        this.utenti.set([]);
        this.loading.set(true);
        return;
      }
      const unsub = onSnapshot(
        collection(db, 'utenti'),
        (snap) => {
          const l = snap.docs.map((d) => ({ email: d.id, ...d.data() }) as Utente);
          l.sort((a, b) => (a.nome || a.email).localeCompare(b.nome || b.email, 'it'));
          this.utenti.set(l);
          this.loading.set(false);
        },
        (err) => {
          console.error(err);
          this.loading.set(false);
        },
      );
      onCleanup(unsub);
    });
  }

  /**
   * Crea l'account di accesso (se non esiste) e abilita l'utente.
   * L'account viene creato su un'istanza Firebase separata, così l'amministratore
   * resta collegato; poi l'utente riceve un'email per impostare la propria password.
   */
  async crea(u: NuovoUtente): Promise<EsitoCreazione> {
    const email = u.email.trim().toLowerCase();
    if ((await getDoc(doc(db, 'utenti', email))).exists()) {
      throw new Error('gia-abilitato');
    }

    let esito: EsitoCreazione = 'creato';
    const app = initializeApp(firebaseConfig, `creazione-utente-${Date.now()}`);
    try {
      const secAuth = initializeAuth(app, { persistence: inMemoryPersistence });
      try {
        await createUserWithEmailAndPassword(secAuth, email, passwordCasuale());
      } catch (e) {
        if ((e as { code?: string }).code !== 'auth/email-already-in-use') throw e;
        esito = 'account-esistente';
      }
      await signOut(secAuth);
    } finally {
      await deleteApp(app);
    }

    await setDoc(doc(db, 'utenti', email), {
      nome: u.nome.trim(),
      ruolo: u.ruolo,
      attivo: true,
      creatoIl: serverTimestamp(),
      creatoDa: this.authSvc.user()?.email ?? '',
    });
    await sendPasswordResetEmail(auth, email);
    return esito;
  }

  aggiorna(u: Utente, modifiche: Partial<Pick<Utente, 'nome' | 'ruolo' | 'attivo'>>): Promise<void> {
    return updateDoc(doc(db, 'utenti', u.email), {
      nome: modifiche.nome ?? u.nome ?? '',
      ruolo: modifiche.ruolo ?? u.ruolo ?? 'operatore',
      attivo: modifiche.attivo ?? u.attivo ?? true,
    });
  }

  rimuovi(u: Utente): Promise<void> {
    return deleteDoc(doc(db, 'utenti', u.email));
  }

  inviaEmailPassword(u: Utente): Promise<void> {
    return sendPasswordResetEmail(auth, u.email);
  }
}

function passwordCasuale(): string {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b));
}
