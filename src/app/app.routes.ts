import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth.service';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Accedi · Matereoil',
    loadComponent: () => import('./pages/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        title: 'Magazzino · Matereoil',
        loadComponent: () => import('./pages/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'scarico',
        title: 'Scarico · Matereoil',
        loadComponent: () => import('./pages/scarico.page').then((m) => m.ScaricoPage),
      },
      {
        path: 'carico',
        title: 'Carico · Matereoil',
        loadComponent: () => import('./pages/carico.page').then((m) => m.CaricoPage),
      },
      {
        path: 'movimenti',
        title: 'Movimenti · Matereoil',
        loadComponent: () => import('./pages/movimenti.page').then((m) => m.MovimentiPage),
      },
      {
        path: 'silos',
        title: 'Silos · Matereoil',
        loadComponent: () => import('./pages/silos.page').then((m) => m.SilosPage),
      },
      {
        path: 'utenti',
        title: 'Utenti · Matereoil',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/utenti.page').then((m) => m.UtentiPage),
      },
      {
        path: 'silos/nuovo',
        title: 'Nuovo silo · Matereoil',
        loadComponent: () => import('./pages/silo-form.page').then((m) => m.SiloFormPage),
      },
      {
        path: 'silos/:id',
        title: 'Modifica silo · Matereoil',
        loadComponent: () => import('./pages/silo-form.page').then((m) => m.SiloFormPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
