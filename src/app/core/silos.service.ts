import { effect, inject, Injectable, signal } from '@angular/core';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { AuthService } from './auth.service';
import { db } from './firebase';
import { Silo } from './models';

export type SiloInput = Omit<Silo, 'id'>;

/**
 * Nota sulle scritture: Firestore applica subito le modifiche alla cache locale,
 * ma la Promise si risolve solo quando il server conferma. Per funzionare anche offline
 * NON la aspettiamo: la restituiamo solo per intercettare eventuali errori.
 */
@Injectable({ providedIn: 'root' })
export class SilosService {
  private readonly auth = inject(AuthService);
  readonly silos = signal<Silo[]>([]);
  readonly loading = signal(true);
  readonly errore = signal<string | null>(null);

  constructor() {
    effect((onCleanup) => {
      if (!this.auth.user()) {
        this.silos.set([]);
        this.loading.set(true);
        return;
      }
      const unsub = onSnapshot(
        query(collection(db, 'silos'), orderBy('nome')),
        (snap) => {
          this.silos.set(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Silo));
          this.loading.set(false);
          this.errore.set(null);
        },
        (err) => {
          console.error(err);
          this.loading.set(false);
          this.errore.set(
            err.code === 'permission-denied'
              ? 'Utente non autorizzato: chiedi all’amministratore di abilitarti.'
              : 'Errore nel caricamento dei silos.',
          );
        },
      );
      onCleanup(unsub);
    });
  }

  byId(id: string | null | undefined): Silo | undefined {
    return this.silos().find((s) => s.id === id);
  }

  crea(data: SiloInput): Promise<void> {
    const ref = doc(collection(db, 'silos'));
    return setDoc(ref, { ...data, creatoIl: serverTimestamp() });
  }

  aggiorna(id: string, data: SiloInput): Promise<void> {
    return updateDoc(doc(db, 'silos', id), { ...data });
  }

  elimina(id: string): Promise<void> {
    return deleteDoc(doc(db, 'silos', id));
  }
}
