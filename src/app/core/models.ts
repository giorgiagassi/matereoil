import { Timestamp } from 'firebase/firestore';

export type TipoDocumento = 'fattura' | 'scontrino' | 'nessuno';
export type TipoMovimento = 'carico' | 'scarico';

export const DOCUMENTI: { value: TipoDocumento; label: string }[] = [
  { value: 'fattura', label: 'Fattura' },
  { value: 'scontrino', label: 'Scontrino' },
  { value: 'nessuno', label: 'Niente' },
];

export function labelDocumento(d?: TipoDocumento): string {
  return DOCUMENTI.find((x) => x.value === d)?.label ?? '';
}

export type Ruolo = 'admin' | 'operatore';

export const RUOLI: { value: Ruolo; label: string }[] = [
  { value: 'operatore', label: 'Operatore' },
  { value: 'admin', label: 'Amministratore' },
];

/** Documento "utenti/{email}": chi è presente (e attivo) può usare l'app. */
export interface Utente {
  /** = ID del documento, in minuscolo */
  email: string;
  nome: string;
  /** assente nei documenti creati a mano: trattato come operatore */
  ruolo?: Ruolo;
  /** assente = attivo */
  attivo?: boolean;
}

export interface Silo {
  id: string;
  nome: string;
  /** Capienza in litri */
  capienza: number;
  /** Litri attualmente presenti */
  giacenza: number;
  note?: string;
}

export interface Movimento {
  id: string;
  tipo: TipoMovimento;
  siloId: string;
  siloNome: string;
  litri: number;
  data: Timestamp;
  note?: string;
  utente?: string;
  // solo scarico
  cliente?: string;
  prezzoLitro?: number;
  totale?: number;
  documento?: TipoDocumento;
  numeroDocumento?: string;
  // solo carico
  provenienza?: string;
}
