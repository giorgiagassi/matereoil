import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const litriFmt = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });
const euroFmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
const dataFmt = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });

export const fmtLitri = (n: number | null | undefined) => `${litriFmt.format(n ?? 0)} L`;
export const fmtEuro = (n: number | null | undefined) => euroFmt.format(n ?? 0);
export const fmtData = (d: Date) => dataFmt.format(d);

/**
 * Converte un numero scritto all'italiana ("1.234,5" o "12,5") o all'inglese ("12.5").
 * Se c'è la virgola è il separatore decimale e i punti sono migliaia; altrimenti il punto è decimale.
 */
export function parseNumero(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  let s = v.trim().replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Validatore: numero valido e >= min (o > min se strict). */
export function numeroValidator(min = 0, strict = true): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    if (c.value === null || c.value === '') return null; // gestito da required
    const n = parseNumero(c.value);
    if (n === null) return { numero: true };
    if (strict ? n <= min : n < min) return { min: true };
    return null;
  };
}

/** yyyy-mm-dd nel fuso locale */
export function oggiISO(d = new Date()): string {
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Da yyyy-mm-dd a Date: se è oggi usa l'ora corrente, altrimenti mezzogiorno. */
export function isoToDate(iso: string): Date {
  if (iso === oggiISO()) return new Date();
  return new Date(`${iso}T12:00:00`);
}
