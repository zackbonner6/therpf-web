import { Routes } from '@angular/router';
import { ShellComponent } from './components/shell.component';
import { authGuard, sessionGuard } from './core/guards';

/**
 * Landing is full-width and sits outside the shell. Everything else renders
 * inside the shell (nav, boxed container, crisis disclaimer). Route `data`
 * drives shell layout: wide (more horizontal room), bare (no boxed card),
 * dark (dark disclaimer footer).
 */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Therpf.ai',
    loadComponent: () => import('./screens/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: '',
    component: ShellComponent,
    children: [
      {
        path: 'sign-in',
        data: { dark: true },
        loadComponent: () => import('./screens/sign-in.component').then((m) => m.SignInComponent),
      },
      {
        path: '',
        canActivateChild: [authGuard],
        children: [
          { path: 'home', data: { wide: true, bare: true }, loadComponent: () => import('./screens/home.component').then((m) => m.HomeComponent) },
          { path: 'honesty', loadComponent: () => import('./screens/honesty-selection.component').then((m) => m.HonestySelectionComponent) },
          { path: 'transition', data: { dark: true }, loadComponent: () => import('./screens/transition.component').then((m) => m.TransitionComponent) },
          { path: 'chat', canActivate: [sessionGuard], loadComponent: () => import('./screens/chat.component').then((m) => m.ChatComponent) },
          { path: 'blind-spot', data: { dark: true }, canActivate: [sessionGuard], loadComponent: () => import('./screens/blind-spot.component').then((m) => m.BlindSpotComponent) },
          { path: 'summary', canActivate: [sessionGuard], loadComponent: () => import('./screens/summary.component').then((m) => m.SummaryComponent) },
          { path: 'journal', data: { wide: true }, loadComponent: () => import('./screens/journal.component').then((m) => m.JournalComponent) },
          { path: 'life-planner', data: { wide: true }, loadComponent: () => import('./screens/life-planner.component').then((m) => m.LifePlannerComponent) },
          { path: 'patterns', data: { wide: true }, loadComponent: () => import('./screens/patterns.component').then((m) => m.PatternsComponent) },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
