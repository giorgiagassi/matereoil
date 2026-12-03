import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DOCUMENTI, labelDocumento, Movimento, TipoDocumento, TipoMovimento } from '../core/models';
import { MovimentiService } from '../core/movimenti.service';
import { SilosService } from '../core/silos.service';
import { ToastService } from '../core/toast.service';
import { Conta } from '../shared/conta';
import { fmtData, fmtEuro, fmtLitri, oggiISO, round2 } from '../shared/format';

@Component({
  selector: 'app-movimenti',
  imports: [FormsModule, Conta],
  template: `
    <div class="page-head">
      <h1>Movimenti</h1>
      <button type="button" class="btn btn-outline btn-sm" (click)="esportaCsv()" [disabled]="!filtrati().length">
        Esporta CSV
      </button>
    </div>

    <details class="card filters" [open]="filtriAttivi()">
      <summary>Filtri{{ filtriAttivi() ? ' (attivi)' : '' }}</summary>
      <div class="filters-grid">
        <label>
          Silo
          <select [ngModel]="fSilo()" (ngModelChange)="fSilo.set($event)">
            <option value="">Tutti</option>
            @for (s of silos.silos(); track s.id) {
              <option [value]="s.id">{{ s.nome }}</option>
            }
          </select>
        </label>
        <label>
          Tipo
          <select [ngModel]="fTipo()" (ngModelChange)="fTipo.set($event)">
            <option value="">Tutti</option>
            <option value="scarico">Scarichi</option>
            <option value="carico">Carichi</option>
          </select>
        </label>
        <label>
          Documento
          <select [ngModel]="fDoc()" (ngModelChange)="fDoc.set($event)">
            <option value="">Tutti</option>
            @for (d of documenti; track d.value) {
              <option [value]="d.value">{{ d.label }}</option>
            }
          </select>
        </label>
        <label>
          Cliente
          <input [ngModel]="fCliente()" (ngModelChange)="fCliente.set($event)" placeholder="cerca…" />
        </label>
        <label>
          Dal
          <input type="date" [ngModel]="fDal()" (ngModelChange)="fDal.set($event)" />
        </label>
        <label>
          Al
          <input type="date" [ngModel]="fAl()" (ngModelChange)="fAl.set($event)" />
        </label>
      </div>
      @if (filtriAttivi()) {
        <button type="button" class="btn-link" (click)="azzeraFiltri()">Azzera filtri</button>
      }
    </details>

    <section class="stats">
      <div class="stat anim-in">
        <span class="stat-label">Scaricati</span>
        <strong><app-conta [valore]="totali().litriScarico" /></strong>
        <span class="stat-sub"><app-conta [valore]="totali().euro" formato="euro" /></span>
      </div>
      <div class="stat anim-in" style="--i: 1">
        <span class="stat-label">Per documento</span>
        <span class="stat-sub">Fattura {{ fmtEuro(totali().perDoc.fattura) }}</span>
        <span class="stat-sub">Scontrino {{ fmtEuro(totali().perDoc.scontrino) }}</span>
        <span class="stat-sub">Niente {{ fmtEuro(totali().perDoc.nessuno) }}</span>
      </div>
    </section>

    @if (mov.loading()) {
      <div class="list">
        <div class="card skeleton skeleton-row"></div>
        <div class="card skeleton skeleton-row"></div>
        <div class="card skeleton skeleton-row"></div>
      </div>
    } @else if (!filtrati().length) {
      <div class="card empty anim-in"><div class="goccia" aria-hidden="true"></div><p>Nessun movimento.</p></div>
    }

    <ul class="list">
      @for (m of filtrati(); track m.id; let i = $index) {
        <li class="card mov anim-in" [style.--i]="i" [class.mov-carico]="m.tipo === 'carico'">
          <div class="mov-top">
            <span class="badge" [class.badge-in]="m.tipo === 'carico'">
              {{ m.tipo === 'carico' ? 'Carico' : 'Scarico' }}
            </span>
            <span class="muted small">{{ fmtData(m.data.toDate()) }} · {{ m.siloNome }}</span>
            <strong class="mov-litri">{{ m.tipo === 'carico' ? '+' : '−' }}{{ fmtLitri(m.litri) }}</strong>
          </div>
          @if (m.tipo === 'scarico') {
            <div class="mov-body">
              <strong>{{ m.cliente }}</strong>
              <span>{{ fmtEuro(m.prezzoLitro) }}/L · <strong>{{ fmtEuro(m.totale) }}</strong></span>
            </div>
            <div class="mov-foot">
              <span class="badge badge-doc">{{ labelDocumento(m.documento) }}{{ m.numeroDocumento ? ' n. ' + m.numeroDocumento : '' }}</span>
              <button type="button" class="btn-link danger" (click)="annulla(m)">Annulla</button>
            </div>
          } @else {
            <div class="mov-foot">
              <span class="muted small">{{ m.provenienza }}</span>
              <button type="button" class="btn-link danger" (click)="annulla(m)">Annulla</button>
            </div>
          }
          @if (m.note) {
            <p class="muted small">{{ m.note }}</p>
          }
        </li>
      }
    </ul>
  `,
})
export class MovimentiPage {
  protected readonly mov = inject(MovimentiService);
  protected readonly silos = inject(SilosService);
  private readonly toast = inject(ToastService);

  protected readonly documenti = DOCUMENTI;
  protected readonly fmtLitri = fmtLitri;
  protected readonly fmtEuro = fmtEuro;
  protected readonly fmtData = fmtData;
  protected readonly labelDocumento = labelDocumento;

  protected readonly fSilo = signal('');
  protected readonly fTipo = signal<'' | TipoMovimento>('');
  protected readonly fDoc = signal<'' | TipoDocumento>('');
  protected readonly fCliente = signal('');
  protected readonly fDal = signal('');
  protected readonly fAl = signal('');

  protected readonly filtriAttivi = computed(
    () => !!(this.fSilo() || this.fTipo() || this.fDoc() || this.fCliente() || this.fDal() || this.fAl()),
  );

  protected readonly filtrati = computed(() => {
    const silo = this.fSilo(),
      tipo = this.fTipo(),
      docu = this.fDoc(),
      cli = this.fCliente().trim().toLowerCase(),
      dal = this.fDal(),
      al = this.fAl();
    return this.mov.movimenti().filter((m) => {
      if (silo && m.siloId !== silo) return false;
      if (tipo && m.tipo !== tipo) return false;
      if (docu && m.documento !== docu) return false;
      if (cli && !(m.cliente ?? '').toLowerCase().includes(cli)) return false;
      if (dal || al) {
        const d = oggiISO(m.data.toDate());
        if (dal && d < dal) return false;
        if (al && d > al) return false;
      }
      return true;
    });
  });

  protected readonly totali = computed(() => {
    let litriScarico = 0,
      euro = 0;
    const perDoc: Record<TipoDocumento, number> = { fattura: 0, scontrino: 0, nessuno: 0 };
    for (const m of this.filtrati()) {
      if (m.tipo !== 'scarico') continue;
      litriScarico += m.litri;
      euro += m.totale ?? 0;
      if (m.documento) perDoc[m.documento] += m.totale ?? 0;
    }
    return { litriScarico: round2(litriScarico), euro: round2(euro), perDoc };
  });

  azzeraFiltri() {
    for (const s of [this.fSilo, this.fTipo, this.fDoc, this.fCliente, this.fDal, this.fAl]) s.set('');
  }

  annulla(m: Movimento) {
    const esiste = !!this.silos.byId(m.siloId);
    const msg =
      `Annullare questo ${m.tipo} di ${fmtLitri(m.litri)}?\n` +
      (esiste
        ? `La giacenza del silo “${m.siloNome}” verrà ${m.tipo === 'scarico' ? 'aumentata' : 'diminuita'} di conseguenza.`
        : 'Il silo non esiste più: verrà eliminato solo il movimento.');
    if (!confirm(msg)) return;
    this.mov.annulla(m, esiste).catch((e) => this.toast.errore('Annullamento non riuscito.', e));
    this.toast.ok('Movimento annullato');
  }

  esportaCsv() {
    const num = (n?: number) => (n ?? 0).toString().replace('.', ',');
    const esc = (s?: string) => `"${(s ?? '').replace(/"/g, '""')}"`;
    const righe = [
      ['Data', 'Tipo', 'Silo', 'Cliente/Provenienza', 'Litri', 'Prezzo €/L', 'Totale €', 'Documento', 'Numero', 'Note', 'Utente'].join(';'),
      ...this.filtrati().map((m) =>
        [
          fmtData(m.data.toDate()),
          m.tipo,
          esc(m.siloNome),
          esc(m.tipo === 'scarico' ? m.cliente : m.provenienza),
          num(m.litri),
          m.tipo === 'scarico' ? num(m.prezzoLitro) : '',
          m.tipo === 'scarico' ? num(m.totale) : '',
          labelDocumento(m.documento),
          esc(m.numeroDocumento),
          esc(m.note),
          esc(m.utente),
        ].join(';'),
      ),
    ];
    // BOM per far leggere correttamente gli accenti a Excel
    const blob = new Blob(['﻿' + righe.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `movimenti-${oggiISO()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
