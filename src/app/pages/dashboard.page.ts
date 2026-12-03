import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { MovimentiService } from '../core/movimenti.service';
import { SilosService } from '../core/silos.service';
import { Conta } from '../shared/conta';
import { fmtLitri, oggiISO } from '../shared/format';
import { ONDA, Tank } from '../shared/tank';

const dataLunga = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Conta, Tank],
  template: `
    <section class="hero anim-in">
      <span class="hero-drop d1" aria-hidden="true"></span>
      <span class="hero-drop d2" aria-hidden="true"></span>
      <span class="hero-drop d3" aria-hidden="true"></span>
      <svg class="hero-wave hero-wave-back" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true"><path [attr.d]="onda" /></svg>
      <svg class="hero-wave" viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true"><path [attr.d]="onda" /></svg>
      <p class="hero-hello">{{ saluto() }}</p>
      <p class="hero-date">{{ oggi }}</p>
      <p class="hero-label">Olio in magazzino</p>
      <p class="hero-big"><app-conta [valore]="totGiacenza()" /></p>
      <div class="hero-bar" role="img" [attr.aria-label]="percTot() + '% della capienza totale'">
        <span [style.width.%]="percTot()"></span>
      </div>
      <p class="hero-sub">
        <app-conta [valore]="percTot()" formato="perc" /> della capienza totale ({{ fmtLitri(totCapienza()) }})
      </p>
    </section>

    @if (silos.errore()) {
      <p class="error card">{{ silos.errore() }}</p>
    }

    <section class="stats">
      <div class="stat anim-in" style="--i: 1">
        <span class="stat-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16" /></svg>
        </span>
        <span class="stat-label">Scaricato oggi</span>
        <strong><app-conta [valore]="oggiTot().litri" /></strong>
        <span class="stat-sub">{{ oggiTot().n }} {{ oggiTot().n === 1 ? 'scarico' : 'scarichi' }}</span>
      </div>
      <div class="stat anim-in" style="--i: 2">
        <span class="stat-ico stat-ico-gold" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M17 6.5A7 7 0 1 0 17 17.5M4 10h9M4 14h9" /></svg>
        </span>
        <span class="stat-label">Incasso oggi</span>
        <strong><app-conta [valore]="oggiTot().euro" formato="euro" /></strong>
        <span class="stat-sub">da scarichi</span>
      </div>
    </section>

    <div class="page-head">
      <h2>I tuoi silos</h2>
      <a routerLink="/silos/nuovo" class="btn-link">+ Aggiungi</a>
    </div>

    @if (silos.loading() && !silos.errore()) {
      <div class="silo-grid">
        <div class="card skeleton skeleton-card"></div>
        <div class="card skeleton skeleton-card"></div>
      </div>
    } @else if (silos.silos().length === 0 && !silos.errore()) {
      <div class="card empty anim-in">
        <div class="goccia" aria-hidden="true"></div>
        <p>Non hai ancora anagrafato nessun silo.</p>
        <a routerLink="/silos/nuovo" class="btn btn-primary">Aggiungi il primo silo</a>
      </div>
    }

    <div class="silo-grid">
      @for (s of silos.silos(); track s.id; let i = $index) {
        <article class="card silo-card anim-in" [style.--i]="i + 3">
          <app-tank [giacenza]="s.giacenza" [capienza]="s.capienza" />
          <div class="silo-info">
            <h3>{{ s.nome }}</h3>
            <p class="silo-qty"><app-conta [valore]="s.giacenza" /></p>
            <p class="muted small">capienza {{ fmtLitri(s.capienza) }}</p>
            <p class="muted small">libero {{ fmtLitri(s.capienza - s.giacenza) }}</p>
            <div class="actions">
              <a class="btn btn-primary btn-sm" routerLink="/scarico" [queryParams]="{ silo: s.id }">Scarico</a>
              <a class="btn btn-outline btn-sm" routerLink="/carico" [queryParams]="{ silo: s.id }">Carico</a>
            </div>
          </div>
        </article>
      }
    </div>
  `,
})
export class DashboardPage {
  protected readonly silos = inject(SilosService);
  private readonly mov = inject(MovimentiService);
  private readonly auth = inject(AuthService);
  protected readonly fmtLitri = fmtLitri;
  protected readonly onda = ONDA;
  protected readonly oggi = dataLunga.format(new Date());

  protected readonly saluto = computed(() => {
    const h = new Date().getHours();
    const s = h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
    const nome = this.auth.profilo()?.nome?.split(' ')[0];
    return nome ? `${s}, ${nome}` : s;
  });

  protected readonly totGiacenza = computed(() =>
    this.silos.silos().reduce((a, s) => a + (s.giacenza || 0), 0),
  );
  protected readonly totCapienza = computed(() =>
    this.silos.silos().reduce((a, s) => a + (s.capienza || 0), 0),
  );
  protected readonly percTot = computed(() => {
    const c = this.totCapienza();
    return c ? Math.max(0, Math.min(100, Math.round((this.totGiacenza() / c) * 100))) : 0;
  });

  protected readonly oggiTot = computed(() => {
    const oggi = oggiISO();
    let litri = 0,
      euro = 0,
      n = 0;
    for (const m of this.mov.movimenti()) {
      if (m.tipo !== 'scarico' || oggiISO(m.data.toDate()) !== oggi) continue;
      litri += m.litri;
      euro += m.totale ?? 0;
      n++;
    }
    return { litri, euro, n };
  });
}
