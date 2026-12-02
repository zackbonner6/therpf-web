import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { SessionStore } from './session.store';

/** Everything past the landing page needs a Therpf token once Google sign-in is configured. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isSignedIn() ? true : inject(Router).parseUrl('/sign-in');
};

/** Chat, Blind Spot and Summary only make sense inside a started session (a refresh loses it). */
export const sessionGuard: CanActivateFn = () => {
  return inject(SessionStore).hasActiveSession() ? true : inject(Router).parseUrl('/home');
};
