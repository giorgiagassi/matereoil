import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DOCUMENTI, TipoDocumento } from '../core/models';
import { Conta } from '../shared/conta';
import { MovimentiService } from '../core/movimenti.service';
import { SilosService } from '../core/silos.service';
import { ToastService } from '../core/toast.service';
import {
  fmtEuro,
  fmtLitri,
  isoToDate,
  numeroValidator,
  oggiISO,
  parseNumero,
  round2,
} from '../shared/format';
import { schizzi } from '../shared/effetti';

@Component({
  selector: 'app-scarico',
  imports: [ReactiveFormsModule, RouterLink, Conta],
  template: `
    <h1>Nuovo scarico</h1>

    @if (!silos.loading() && silos.silos().length === 0) {
      <p class="card empty">Nessun silo presente. <a routerLink="/silos/nuovo">Crea il primo silo</a></p>
    }

    <form [formGroup]="form" (ngSubmit)="salva($event)" class="card form anim-in" novalidate>
      <label>
        Silo
        <select formControlName="siloId">
          <option value="" disabled>Seleziona il silo…</option>
          @for (s of silos.silos(); track s.id) {
            <option [value]="s.id">{{ s.nome }} — {{ fmtLitri(s.giacenza) }}</option>
          }
        </select>
      </label>

      <label>
        Cliente (a chi è stato dato)
        <input formControlName="cliente" list="elenco-clienti" autocomplete="off" autocapitalize="words" />
        <datalist id="elenco-clienti">
          @for (c of mov.clienti(); track c) {
            <option [value]="c"></option>
          }
        </datalist>
      </label>

      <div class="row">
        <label>
          Quantità (litri)
          <input formControlName="litri" inputmode="decimal" placeholder="0" />
        </label>
        <label>
          Prezzo €/litro
          <input formControlName="prezzoLitro" inputmode="decimal" placeholder="0,00" />
        </label>
      </div>

      <div class="total" [class.total-on]="totale() > 0">
        <span>Totale</span>
        <strong><app-conta [valore]="totale()" formato="euro" [durata]="400" /></strong>
      </div>

      <fieldset class="segmented">
        <legend>Documento</legend>
        <div class="segmented-options">
          @for (d of documenti; track d.value) {
            <label><input type="radio" formControlName="documento" [value]="d.value" /> {{ d.label }}</label>
          }
        </div>
      </fieldset>

      @if (valori().documento !== 'nessuno') {
        <label>
          Numero {{ valori().documento === 'fattura' ? 'fattura' : 'scontrino' }} (facoltativo)
          <input formControlName="numeroDocumento" autocomplete="off" />
        </label>
      }

      <label>
        Data
        <input type="date" formControlName="data" [max]="oggi" />
      </label>

      <label>
        Note (facoltative)
        <textarea formControlName="note" rows="2"></textarea>
      </label>

      @if (errore()) {
        <p class="error">{{ errore() }}</p>
      }

      <button class="btn btn-primary btn-block" type="submit">Registra scarico</button>
    </form>
  `,
})
export class ScaricoPage implements OnInit {
  protected readonly silos = inject(SilosService);
  protected readonly mov = inject(MovimentiService);
  private readonly toast = inject(ToastService);

  /** ?silo=ID dalla dashboard */
  readonly silo = input<string>();

  protected readonly documenti = DOCUMENTI;
  protected readonly fmtLitri = fmtLitri;
  protected readonly fmtEuro = fmtEuro;
  protected readonly oggi = oggiISO();
  protected readonly errore = signal<string | null>(null);

  protected readonly form = new FormGroup({
    siloId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    cliente: new FormControl('', { nonNullable: true, validators: Validators.required }),
    litri: new FormControl('', { nonNullable: true, validators: [Validators.required, numeroValidator(0)] }),
    prezzoLitro: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, numeroValidator(0, false)],
    }),
    documento: new FormControl<TipoDocumento>('scontrino', { nonNullable: true }),
    numeroDocumento: new FormControl('', { nonNullable: true }),
    data: new FormControl(oggiISO(), { nonNullable: true, validators: Validators.required }),
    note: new FormControl('', { nonNullable: true }),
  });

  protected readonly valori = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  protected readonly totale = computed(() => {
    const l = parseNumero(this.valori().litri) ?? 0;
    const p = parseNumero(this.valori().prezzoLitro) ?? 0;
    return round2(round2(l) * round2(p));
  });

  ngOnInit() {
    const id = this.silo();
    if (id) this.form.controls.siloId.setValue(id);
  }

  salva(ev?: Event) {
    this.errore.set(null);
    const v = this.form.getRawValue();
    const c = this.form.controls;
    if (c.siloId.invalid) return this.errore.set('Seleziona il silo.');
    if (c.cliente.invalid) return this.errore.set('Indica a chi è stato dato l’olio.');
    if (c.litri.invalid) return this.errore.set('Inserisci una quantità valida (maggiore di zero).');
    if (c.prezzoLitro.invalid) return this.errore.set('Inserisci un prezzo valido.');
    if (c.data.invalid) return this.errore.set('Inserisci la data.');

    const silo = this.silos.byId(v.siloId);
    if (!silo) return this.errore.set('Silo non trovato.');
    const litri = parseNumero(v.litri)!;
    if (litri > silo.giacenza + 0.001) {
      return this.errore.set(
        `Nel silo “${silo.nome}” ci sono solo ${fmtLitri(silo.giacenza)}. Registra prima un carico o correggi la giacenza.`,
      );
    }

    this.mov
      .registraScarico({
        silo,
        cliente: v.cliente,
        litri,
        prezzoLitro: parseNumero(v.prezzoLitro)!,
        documento: v.documento,
        numeroDocumento: v.documento === 'nessuno' ? '' : v.numeroDocumento,
        data: isoToDate(v.data),
        note: v.note,
      })
      .catch((e) => this.toast.errore('Lo scarico NON è stato salvato sul server. Controlla i movimenti.', e));

    schizzi((ev as SubmitEvent | undefined)?.submitter);
    this.toast.ok(`Scarico di ${fmtLitri(litri)} registrato`);
    // Pronto per il prossimo inserimento: tengo silo, documento e data.
    this.form.reset({ siloId: v.siloId, documento: v.documento, data: v.data, prezzoLitro: v.prezzoLitro });
  }
}
