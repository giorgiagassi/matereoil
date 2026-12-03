import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { Toasts } from './core/toast.service';
import { ripple } from './shared/effetti';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Toasts],
  host: {
    '(window:online)': 'online.set(true)', '(window:offline)': 'online.set(false)',
    '(document:pointerdown)': 'ripple($event)',
  },
  template: `
    @if (auth.user()) {
      <div class="sfondo" aria-hidden="true"><i></i><i></i><i></i></div>
      <header class="topbar">
        <a routerLink="/" class="brand">
          <img src="brand/logo.svg" alt="" class="brand-logo" />
          <span>Matereoil</span>
        </a>
        @if (!online()) {
          <span class="badge badge-offline" title="Le modifiche verranno sincronizzate appena torna la rete">Offline</span>
        }
        <button type="button" class="btn-link" (click)="logout()">Esci</button>
      </header>
    }

    <main class="content" [class.content-nav]="auth.user()">
      <router-outlet />
    </main>

    @if (auth.user()) {
      <nav class="bottom-nav">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
          <span class="ico"><svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" /></svg></span>
          Magazzino
        </a>
        <a routerLink="/scarico" routerLinkActive="active">
          <span class="ico"><svg viewBox="0 0 24 24"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16" /></svg></span>
          Scarico
        </a>
        <a routerLink="/movimenti" routerLinkActive="active">
          <span class="ico"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10" /></svg></span>
          Movimenti
        </a>
        <a routerLink="/silos" routerLinkActive="active">
          <span class="ico"><svg viewBox="0 0 24 24"><path d="M6 6c0-1.7 2.7-3 6-3s6 1.3 6 3v12c0 1.7-2.7 3-6 3s-6-1.3-6-3zM6 6c0 1.7 2.7 3 6 3s6-1.3 6-3" /></svg></span>
          Silos
        </a>
        @if (auth.isAdmin()) {
          <a routerLink="/utenti" routerLinkActive="active">
            <span class="ico"><svg viewBox="0 0 24 24"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a6 6 0 0 0-4-5.6" /></svg></span>
            Utenti
          </a>
        }
      </nav>
    }
    <app-toasts />
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly online = signal(navigator.onLine);
  protected readonly ripple = ripple;

  async logout() {
    if (!confirm('Vuoi uscire?')) return;
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
