import { Component, computed, effect, input, OnDestroy, signal, untracked } from '@angular/core';
import { fmtEuro, fmtLitri } from './format';

/** true se l'utente ha chiesto al sistema di ridurre le animazioni */
export const riduciMovimento = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Numero che "scorre" fino al valore finale quando cambia. */
@Component({
  selector: 'app-conta',
  template: `{{ testo() }}`,
  host: { class: 'conta' },
})
export class Conta implements OnDestroy {
  readonly valore = input.required<number>();
  readonly formato = input<'litri' | 'euro' | 'intero' | 'perc'>('litri');
  readonly durata = input(900);

  private readonly mostrato = signal(0);
  private raf = 0;

  protected readonly testo = computed(() => {
    const v = this.mostrato();
    switch (this.formato()) {
      case 'euro':
        return fmtEuro(v);
      case 'intero':
        return String(Math.round(v));
      case 'perc':
        return `${Math.round(v)}%`;
      default:
        return fmtLitri(v);
    }
  });

  constructor() {
    effect(() => {
      const a = this.valore() ?? 0;
      const da = untracked(this.mostrato);
      cancelAnimationFrame(this.raf);
      if (riduciMovimento() || da === a) {
        this.mostrato.set(a);
        return;
      }
      const d = untracked(this.durata);
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / d);
        const e = 1 - Math.pow(1 - k, 3); // ease-out
        this.mostrato.set(k === 1 ? a : da + (a - da) * e);
        if (k < 1) this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    });
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.raf);
  }
}
