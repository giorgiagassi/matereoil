import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MovimentiService } from '../core/movimenti.service';
import { SilosService } from '../core/silos.service';
import { ToastService } from '../core/toast.service';
import { schizzi } from '../shared/effetti';
import { fmtLitri, isoToDate, numeroValidator, oggiISO, parseNumero } from '../shared/format';

@Component({
  selector: 'app-carico',
  imports: [ReactiveFormsModule],
  template: `
    <h1>Carico silo</h1>
    <p class="muted">Registra l’olio messo nel silo: la giacenza aumenta di conseguenza.</p>

    <form [formGroup]="form" (ngSubmit)="salva($event)" class="card form anim-in" novalidate>
      <label>
        Silo
        <select formControlName="siloId">
          <option value="" disabled>Seleziona il silo…</option>
          @for (s of silos.silos(); track s.id) {
            <option [value]="s.id">{{ s.nome }} — libero {{ fmtLitri(s.capienza - s.giacenza) }}</option>
          }
        </select>
      </label>

      <label>
        Quantità (litri)
        <input formControlName="litri" inputmode="decimal" placeholder="0" />
      </label>

      <label>
        Provenienza (facoltativa)
        <input formControlName="provenienza" placeholder="es. molitura, fornitore…" />
      </label>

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
      <button class="btn btn-primary btn-block" type="submit">Registra carico</button>
    </form>
  `,
})
export class CaricoPage implements OnInit {
  protected readonly silos = inject(SilosService);
  private readonly mov = inject(MovimentiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly silo = input<string>();
  protected readonly fmtLitri = fmtLitri;
  protected readonly oggi = oggiISO();
  protected readonly errore = signal<string | null>(null);

  protected readonly form = new FormGroup({
    siloId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    litri: new FormControl('', { nonNullable: true, validators: [Validators.required, numeroValidator(0)] }),
    provenienza: new FormControl('', { nonNullable: true }),
    data: new FormControl(oggiISO(), { nonNullable: true, validators: Validators.required }),
    note: new FormControl('', { nonNullable: true }),
  });

  ngOnInit() {
    const id = this.silo();
    if (id) this.form.controls.siloId.setValue(id);
  }

  salva(ev?: Event) {
    this.errore.set(null);
    const v = this.form.getRawValue();
    const silo = this.silos.byId(v.siloId);
    if (!silo) return this.errore.set('Seleziona il silo.');
    if (this.form.controls.litri.invalid) return this.errore.set('Inserisci una quantità valida.');
    if (this.form.controls.data.invalid) return this.errore.set('Inserisci la data.');
    const litri = parseNumero(v.litri)!;
    const libero = silo.capienza - silo.giacenza;
    if (litri > libero + 0.001 &&
      !confirm(`Il silo ha solo ${fmtLitri(libero)} liberi: superi la capienza. Registrare comunque?`)) {
      return;
    }

    this.mov
      .registraCarico({ silo, litri, provenienza: v.provenienza, data: isoToDate(v.data), note: v.note })
      .catch((e) => this.toast.errore('Il carico NON è stato salvato sul server.', e));
    schizzi((ev as SubmitEvent | undefined)?.submitter);
    this.toast.ok(`Carico di ${fmtLitri(litri)} registrato`);
    this.router.navigateByUrl('/');
  }
}
