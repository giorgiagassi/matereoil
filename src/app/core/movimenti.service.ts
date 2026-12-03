import { computed, effect, inject, Injectable, signal } from '@angular/core';
import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { round2 } from '../shared/format';
import { AuthService } from './auth.service';
import { db } from './firebase';
import { Movimento, Silo, TipoDocumento } from './models';

/** Quanti movimenti recenti tenere sincronizzati sul dispositivo. */
const MAX_MOVIMENTI = 2000;

export interface ScaricoInput {
  silo: Silo;
  cliente: string;
  litri: number;
  prezzoLitro: number;
  documento: TipoDocumento;
  numeroDocumento?: string;
  data: Date;
  note?: string;
}

export interface CaricoInput {
  silo: Silo;
  litri: number;
  provenienza?: string;
  data: Date;
  note?: string;
}

@Injectable({ providedIn: 'root' })
export class MovimentiService {
  private readonly auth = inject(AuthService);
  readonly movimenti = signal<Movimento[]>([]);
  readonly loading = signal(true);

  /** Elenco clienti già usati, per l'autocompletamento. */
  readonly clienti = computed(() => {
    const set = new Set<string>();
    for (const m of this.movimenti()) if (m.cliente) set.add(m.cliente);
    return [...set].sort((a, b) => a.localeCompare(b, 'it'));
  });

  constructor() {
    effect((onCleanup) => {
      if (!this.auth.user()) {
        this.movimenti.set([]);
        this.loading.set(true);
        return;
      }
      const q = query(collection(db, 'movimenti'), orderBy('data', 'desc'), limit(MAX_MOVIMENTI));
      const unsub = onSnapshot(
        q,
        (snap) => {
          this.movimenti.set(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Movimento));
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

  /** Registra lo scarico e scala la giacenza del silo in un'unica scrittura atomica. */
  registraScarico(s: ScaricoInput): Promise<void> {
    const litri = round2(s.litri);
    const prezzoLitro = round2(s.prezzoLitro);
    const batch = writeBatch(db);
    batch.set(doc(collection(db, 'movimenti')), {
      tipo: 'scarico',
      siloId: s.silo.id,
      siloNome: s.silo.nome,
      litri,
      cliente: s.cliente.trim(),
      prezzoLitro,
      totale: round2(litri * prezzoLitro),
      documento: s.documento,
      numeroDocumento: s.numeroDocumento?.trim() ?? '',
      data: Timestamp.fromDate(s.data),
      note: s.note?.trim() ?? '',
      utente: this.auth.user()?.email ?? '',
      creatoIl: serverTimestamp(),
    });
    batch.update(doc(db, 'silos', s.silo.id), { giacenza: increment(-litri) });
    return batch.commit();
  }

  /** Registra un carico (riempimento) e aumenta la giacenza del silo. */
  registraCarico(c: CaricoInput): Promise<void> {
    const litri = round2(c.litri);
    const batch = writeBatch(db);
    batch.set(doc(collection(db, 'movimenti')), {
      tipo: 'carico',
      siloId: c.silo.id,
      siloNome: c.silo.nome,
      litri,
      provenienza: c.provenienza?.trim() ?? '',
      data: Timestamp.fromDate(c.data),
      note: c.note?.trim() ?? '',
      utente: this.auth.user()?.email ?? '',
      creatoIl: serverTimestamp(),
    });
    batch.update(doc(db, 'silos', c.silo.id), { giacenza: increment(litri) });
    return batch.commit();
  }

  /** Elimina un movimento registrato per errore e ripristina la giacenza del silo. */
  annulla(m: Movimento, siloEsiste: boolean): Promise<void> {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'movimenti', m.id));
    if (siloEsiste) {
      const delta = m.tipo === 'scarico' ? m.litri : -m.litri;
      batch.update(doc(db, 'silos', m.siloId), { giacenza: increment(delta) });
    }
    return batch.commit();
  }
}
