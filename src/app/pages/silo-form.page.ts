import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SilosService } from '../core/silos.service';
import { ToastService } from '../core/toast.service';
import { schizzi } from '../shared/effetti';
import { numeroValidator, parseNumero, round2 } from '../shared/format';

@Component({
  selector: 'app-silo-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>{{ id() ? 'Modifica silo' : 'Nuovo silo' }}</h1>

    @if (id() && !silos.loading() && !esistente()) {
      <p class="card error">Silo non trovato. <a routerLink="/silos">Torna all’elenco</a></p>
    } @else {
      <form [formGroup]="form" (ngSubmit)="salva($event)" class="card form anim-in" novalidate>
        <label>
          Nome
          <input formControlName="nome" placeholder="es. Silo 1 – Extravergine" maxlength="80" />
        </label>
        <label>
          Capienza (litri)
          <input formControlName="capienza" inputmode="decimal" placeholder="es. 5000" />
        </label>
        <label>
          {{ id() ? 'Giacenza attuale (litri) – modifica solo per rettifiche' : 'Olio già presente (litri)' }}
          <input formControlName="giacenza" inputmode="decimal" placeholder="0" />
        </label>
        <label>
          Note (facoltative)
          <textarea formControlName="note" rows="2" placeholder="tipo di olio, annata, posizione…"></textarea>
        </label>

        @if (errore()) {
          <p class="error">{{ errore() }}</p>
        }
        <button class="btn btn-primary btn-block" type="submit">Salva</button>
        @if (esistente()) {
          <button type="button" class="btn btn-danger-outline btn-block" (click)="elimina()">Elimina silo</button>
        }
      </form>
    }
  `,
})
export class SiloFormPage {
  protected readonly silos = inject(SilosService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** :id della rotta (assente per "nuovo") */
  readonly id = input<string>();
  protected readonly esistente = computed(() => this.silos.byId(this.id()));
  protected readonly errore = signal<string | null>(null);
  private compilato = false;

  protected readonly form = new FormGroup({
    nome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
    capienza: new FormControl('', { nonNullable: true, validators: [Validators.required, numeroValidator(0)] }),
    giacenza: new FormControl('0', { nonNullable: true, validators: [numeroValidator(0, false)] }),
    note: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    // I silos arrivano in modo asincrono: compilo il form appena il silo è disponibile.
    effect(() => {
      const s = this.esistente();
      if (s && !this.compilato) {
        this.compilato = true;
        this.form.setValue({
          nome: s.nome,
          capienza: String(s.capienza).replace('.', ','),
          giacenza: String(s.giacenza).replace('.', ','),
          note: s.note ?? '',
        });
      }
    });
  }

  salva(ev?: Event) {
    this.errore.set(null);
    const v = this.form.getRawValue();
    if (this.form.controls.nome.invalid) return this.errore.set('Inserisci il nome del silo.');
    if (this.form.controls.capienza.invalid) return this.errore.set('Inserisci una capienza valida.');
    if (this.form.controls.giacenza.invalid) return this.errore.set('Giacenza non valida.');
    const nome = v.nome.trim();
    const capienza = round2(parseNumero(v.capienza)!);
    const giacenza = round2(parseNumero(v.giacenza) ?? 0);
    if (giacenza > capienza) return this.errore.set('La giacenza non può superare la capienza.');
    const doppio = this.silos
      .silos()
      .some((s) => s.id !== this.id() && s.nome.toLowerCase() === nome.toLowerCase());
    if (doppio) return this.errore.set('Esiste già un silo con questo nome.');

    const data = { nome, capienza, giacenza, note: v.note.trim() };
    const id = this.id();
    const p = id ? this.silos.aggiorna(id, data) : this.silos.crea(data);
    p.catch((e) => this.toast.errore('Salvataggio del silo NON riuscito sul server.', e));
    schizzi((ev as SubmitEvent | undefined)?.submitter);
    this.toast.ok(id ? 'Silo aggiornato' : 'Silo creato');
    this.router.navigateByUrl('/silos');
  }

  elimina() {
    const s = this.esistente();
    if (!s) return;
    if (s.giacenza > 0) {
      this.errore.set('Puoi eliminare solo un silo vuoto (giacenza 0). I movimenti passati restano nello storico.');
      return;
    }
    if (!confirm(`Eliminare definitivamente il silo “${s.nome}”?`)) return;
    this.silos.elimina(s.id).catch((e) => this.toast.errore('Eliminazione non riuscita.', e));
    this.toast.ok('Silo eliminato');
    this.router.navigateByUrl('/silos');
  }
}
