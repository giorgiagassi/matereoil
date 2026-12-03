import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-bg" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="login">
      <img src="brand/logo.svg" alt="Matereoil" class="login-logo" />
      <h1>Magazzino olio</h1>
      <p class="muted login-sub">Accedi per gestire silos e scarichi</p>
      <form [formGroup]="form" (ngSubmit)="accedi()" class="card form login-card">
        <label>
          Email
          <input type="email" formControlName="email" autocomplete="username" inputmode="email" />
        </label>
        <label>
          Password
          <input type="password" formControlName="password" autocomplete="current-password" />
        </label>
        @if (errore()) {
          <p class="error">{{ errore() }}</p>
        }
        <button class="btn btn-primary btn-block" type="submit" [disabled]="attesa()">
          {{ attesa() ? 'Accesso…' : 'Accedi' }}
        </button>
        <button type="button" class="btn-link" (click)="reset()">Password dimenticata?</button>
      </form>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly errore = signal<string | null>(null);
  protected readonly attesa = signal(false);
  protected readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  async accedi() {
    if (this.form.invalid) {
      this.errore.set('Inserisci email e password.');
      return;
    }
    this.errore.set(null);
    this.attesa.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      await this.auth.login(email, password);
      await this.router.navigateByUrl('/');
    } catch (e: unknown) {
      const code = (e as { code?: string }).code ?? '';
      this.errore.set(
        code === 'auth/network-request-failed'
          ? 'Nessuna connessione: per il primo accesso serve la rete.'
          : code === 'auth/too-many-requests'
            ? 'Troppi tentativi, riprova tra qualche minuto.'
            : 'Email o password non corretti.',
      );
    } finally {
      this.attesa.set(false);
    }
  }

  async reset() {
    const email = this.form.controls.email.value;
    if (!email) {
      this.errore.set('Scrivi la tua email e poi premi “Password dimenticata?”.');
      return;
    }
    try {
      await this.auth.resetPassword(email);
      this.toast.ok('Ti abbiamo inviato un’email per reimpostare la password.');
    } catch (e) {
      this.toast.errore('Impossibile inviare l’email di reset.', e);
    }
  }
}
