import { Component, inject, Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  testo: string;
  tipo: 'ok' | 'errore';
  durata: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  ok(testo: string) {
    this.push(testo, 'ok');
  }

  errore(testo: string, err?: unknown) {
    if (err) console.error(err);
    this.push(testo, 'errore');
  }

  private push(testo: string, tipo: Toast['tipo']) {
    const t = { id: ++this.seq, testo, tipo, durata: tipo === 'errore' ? 6000 : 3000 };
    this.toasts.update((l) => [...l, t]);
    setTimeout(() => this.toasts.update((l) => l.filter((x) => x.id !== t.id)), t.durata);
  }
}

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.toast-errore]="t.tipo === 'errore'" animate.leave="toast-esce">
          <svg class="toast-ico" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            @if (t.tipo === 'ok') {
              <path d="m7 12.5 3.2 3.2L17 9" />
            } @else {
              <path d="M12 7v6M12 16.5v.5" />
            }
          </svg>
          <span>{{ t.testo }}</span>
          <i class="toast-bar" [style.animation-duration.ms]="t.durata" aria-hidden="true"></i>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected readonly toast = inject(ToastService);
}
