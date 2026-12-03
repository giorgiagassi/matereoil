import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SilosService } from '../core/silos.service';
import { fmtLitri } from '../shared/format';

@Component({
  selector: 'app-silos',
  imports: [RouterLink],
  template: `
    <div class="page-head">
      <h1>Anagrafica silos</h1>
      <a routerLink="/silos/nuovo" class="btn btn-primary btn-sm">+ Nuovo</a>
    </div>

    @if (silos.loading()) {
      <div class="list">
        <div class="card skeleton skeleton-row"></div>
        <div class="card skeleton skeleton-row"></div>
        <div class="card skeleton skeleton-row"></div>
      </div>
    } @else if (silos.silos().length === 0) {
      <div class="card empty anim-in"><div class="goccia" aria-hidden="true"></div><p>Nessun silo. Premi “+ Nuovo” per aggiungerne uno.</p></div>
    }

    <ul class="list">
      @for (s of silos.silos(); track s.id; let i = $index) {
        <li class="anim-in" [style.--i]="i">
          <a [routerLink]="['/silos', s.id]" class="card list-item">
            <div>
              <strong>{{ s.nome }}</strong>
              @if (s.note) {
                <div class="muted small">{{ s.note }}</div>
              }
            </div>
            <div class="right">
              <div>{{ fmtLitri(s.giacenza) }}</div>
              <div class="muted small">/ {{ fmtLitri(s.capienza) }}</div>
            </div>
          </a>
        </li>
      }
    </ul>
  `,
})
export class SilosPage {
  protected readonly silos = inject(SilosService);
  protected readonly fmtLitri = fmtLitri;
}
