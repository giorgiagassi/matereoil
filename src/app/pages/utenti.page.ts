import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { RUOLI, Ruolo, Utente } from '../core/models';
import { ToastService } from '../core/toast.service';
import { UtentiService } from '../core/utenti.service';
import { schizzi } from '../shared/effetti';

@Component({
  selector: 'app-utenti',
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-head">
      <h1>Utenti</h1>
      <button type="button" class="btn btn-sm" [class.btn-primary]="!apriForm()" [class.btn-outline]="apriForm()"
        (click)="apriForm.set(!apriForm())" [attr.aria-expanded]="apriForm()">
        {{ apriForm() ? 'Chiudi' : '+ Nuovo' }}
      </button>
    </div>

    @if (!svc.loading()) {
      <div class="u-riepilogo anim-in">
        <span class="u-chip"><strong>{{ conteggi().tot }}</strong> {{ conteggi().tot === 1 ? 'utente' : 'utenti' }}</span>
        <span class="u-chip u-chip-gold"><strong>{{ conteggi().admin }}</strong> admin</span>
        @if (conteggi().off) {
          <span class="u-chip u-chip-off"><strong>{{ conteggi().off }}</strong> {{ conteggi().off === 1 ? 'disattivato' : 'disattivati' }}</span>
        }
      </div>
    }

    @if (apriForm()) {
      <form [formGroup]="form" (ngSubmit)="crea($event)" class="card form u-nuovo" novalidate
        animate.enter="u-apre" animate.leave="u-chiude">
        <div class="u-nuovo-head">
          <span class="avatar avatar-lg" [class]="'avatar avatar-lg av-' + tinta(valori().nome || valori().email || '')" aria-hidden="true">
            {{ iniziali(valori().nome || valori().email || '') || '+' }}
          </span>
          <div>
            <h2>Nuovo utente</h2>
            <p class="muted small">Riceverà un’email per scegliere la password.</p>
          </div>
        </div>
        <label>
          Nome e cognome
          <input formControlName="nome" autocomplete="off" autocapitalize="words" placeholder="es. Mario Rossi" />
        </label>
        <label>
          Email
          <input type="email" formControlName="email" inputmode="email" autocomplete="off" autocapitalize="none" placeholder="nome@esempio.it" />
        </label>
        <fieldset class="segmented">
          <legend>Ruolo</legend>
          <div class="segmented-options segmented-2">
            @for (r of ruoli; track r.value) {
              <label><input type="radio" formControlName="ruolo" [value]="r.value" /> {{ r.label }}</label>
            }
          </div>
        </fieldset>
        @if (errore()) {
          <p class="error">{{ errore() }}</p>
        }
        <button class="btn btn-primary btn-block" type="submit" [disabled]="attesa()">
          {{ attesa() ? 'Creazione…' : 'Crea utente e invia email' }}
        </button>
      </form>
    }

    @if (svc.loading()) {
      <div class="list">
        <div class="card skeleton skeleton-row"></div>
        <div class="card skeleton skeleton-row"></div>
        <div class="card skeleton skeleton-row"></div>
      </div>
    } @else if (!svc.utenti().length) {
      <div class="card empty anim-in"><div class="goccia" aria-hidden="true"></div><p>Nessun utente abilitato.</p></div>
    }

    <ul class="list">
      @for (u of svc.utenti(); track u.email; let i = $index) {
        @let io = u.email === mia();
        @let off = u.attivo === false;
        @let admin = u.ruolo === 'admin';
        <li class="card utente anim-in" [style.--i]="i" [class.utente-off]="off" [class.utente-io]="io">
          <div class="utente-top">
            <span [class]="'avatar av-' + tinta(u.nome || u.email)" aria-hidden="true">
              {{ iniziali(u.nome || u.email) }}
              @if (!off) {<i class="avatar-dot"></i>}
            </span>
            <div class="utente-id">
              <strong>
                {{ u.nome || '(senza nome)' }}
                @if (io) {<span class="u-tag">Tu</span>}
              </strong>
              <span class="muted small">{{ u.email }}</span>
            </div>
            @if (io) {
              <span class="badge">{{ admin ? 'Admin' : 'Operatore' }}</span>
            } @else {
              <label class="switch" [title]="off ? 'Riattiva' : 'Disattiva'">
                <input type="checkbox" [checked]="!off" (change)="attiva(u, $any($event.target))"
                  [attr.aria-label]="(off ? 'Riattiva ' : 'Disattiva ') + (u.nome || u.email)" />
                <span></span>
              </label>
            }
          </div>

          @if (!io) {
            <div class="utente-actions">
              <div class="u-ruolo" role="group" aria-label="Ruolo">
                @for (r of ruoli; track r.value) {
                  <button type="button" [class.on]="(u.ruolo ?? 'operatore') === r.value"
                    [attr.aria-pressed]="(u.ruolo ?? 'operatore') === r.value" (click)="cambiaRuolo(u, r.value)">
                    {{ r.value === 'admin' ? 'Admin' : r.label }}
                  </button>
                }
              </div>
              <button type="button" class="icon-btn" (click)="emailPassword(u)" title="Reinvia email password" aria-label="Reinvia email password">
                <svg viewBox="0 0 24 24"><path d="M3 6h18v12H3zM3 7l9 6 9-6" /></svg>
              </button>
              <button type="button" class="icon-btn icon-btn-danger" (click)="rimuovi(u)" title="Rimuovi" aria-label="Rimuovi utente">
                <svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
              </button>
            </div>
          }
        </li>
      }
    </ul>
  `,
})
export class UtentiPage {
  protected readonly svc = inject(UtentiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly ruoli = RUOLI;
  protected readonly errore = signal<string | null>(null);
  protected readonly attesa = signal(false);
  protected readonly apriForm = signal(false);
  protected readonly mia = () => this.auth.user()?.email?.toLowerCase();

  protected readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    nome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
    ruolo: new FormControl<Ruolo>('operatore', { nonNullable: true }),
  });
  protected readonly valori = toSignal(this.form.valueChanges, { initialValue: this.form.value });

  protected readonly conteggi = computed(() => {
    const l = this.svc.utenti();
    return {
      tot: l.length,
      admin: l.filter((u) => u.ruolo === 'admin').length,
      off: l.filter((u) => u.attivo === false).length,
    };
  });

  /** "Mario Rossi" → "MR"; "mario@x.it" → "MA" */
  protected iniziali(s: string): string {
    const parole = s.split('@')[0].trim().split(/[\s._-]+/).filter(Boolean);
    if (!parole.length) return '';
    const a = parole.length > 1 ? parole[0][0] + parole[parole.length - 1][0] : parole[0].slice(0, 2);
    return a.toUpperCase();
  }

  /** Colore stabile dell'avatar (0-3) ricavato dal nome. */
  protected tinta(s: string): number {
    let h = 0;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
    return Math.abs(h) % 4;
  }

  async crea(ev?: Event) {
    this.errore.set(null);
    const c = this.form.controls;
    if (c.email.invalid) return this.errore.set('Inserisci un’email valida.');
    if (c.nome.invalid) return this.errore.set('Inserisci il nome.');
    if (!navigator.onLine) return this.errore.set('Per creare un utente serve la connessione.');

    this.attesa.set(true);
    try {
      const v = this.form.getRawValue();
      const esito = await this.svc.crea(v);
      this.toast.ok(
        esito === 'creato'
          ? `Utente creato: abbiamo inviato a ${v.email} l’email per impostare la password.`
          : `${v.email} aveva già un account: ora è abilitato e gli abbiamo inviato l’email per la password.`,
      );
      schizzi((ev as SubmitEvent | undefined)?.submitter);
      this.form.reset({ ruolo: 'operatore' });
      this.apriForm.set(false);
    } catch (e) {
      const code = (e as { code?: string; message?: string }).code ?? (e as Error).message;
      this.errore.set(
        code === 'gia-abilitato'
          ? 'Questo utente è già nell’elenco.'
          : code === 'auth/invalid-email'
            ? 'Email non valida.'
            : code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
              ? 'Nella console Firebase la creazione di account è disattivata (Authentication → Impostazioni → Azioni utente).'
              : code === 'permission-denied'
                ? 'Non hai i permessi di amministratore.'
                : 'Creazione non riuscita. Riprova.',
      );
      console.error(e);
    } finally {
      this.attesa.set(false);
    }
  }

  cambiaRuolo(u: Utente, ruolo: Ruolo) {
    if ((u.ruolo ?? 'operatore') === ruolo) return;
    this.svc
      .aggiorna(u, { ruolo })
      .catch((e) => this.toast.errore('Modifica non riuscita.', e));
    this.toast.ok(`${u.nome || u.email}: ruolo aggiornato`);
  }

  attiva(u: Utente, el: HTMLInputElement) {
    const attivo = el.checked;
    if (!attivo && !confirm(`Disattivare ${u.nome || u.email}? Non potrà più vedere né inserire dati.`)) {
      el.checked = true;
      return;
    }
    this.svc.aggiorna(u, { attivo }).catch((e) => this.toast.errore('Modifica non riuscita.', e));
    this.toast.ok(attivo ? 'Utente riattivato' : 'Utente disattivato');
  }

  async emailPassword(u: Utente) {
    try {
      await this.svc.inviaEmailPassword(u);
      this.toast.ok(`Email inviata a ${u.email}`);
    } catch (e) {
      this.toast.errore('Invio non riuscito.', e);
    }
  }

  rimuovi(u: Utente) {
    if (!confirm(`Rimuovere ${u.nome || u.email} dall’elenco? Perderà subito l’accesso ai dati.`)) return;
    this.svc.rimuovi(u).catch((e) => this.toast.errore('Rimozione non riuscita.', e));
    this.toast.ok('Utente rimosso');
  }
}
