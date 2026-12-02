import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export interface TherpfUser {
  user_id: string;
  [key: string]: unknown;
}

const STORAGE_KEY = 'therpf-auth';

/**
 * Google sign-in state. Flow: Google button -> Google ID token ->
 * POST /auth/google -> Therpf bearer token (kept here) -> sent on every call.
 * Auth is only enforced when environment.googleClientId is set; without it the
 * app runs in dev mode (backend AUTH_MODE=development needs no token).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly googleClientId = environment.googleClientId;
  readonly enabled = Boolean(this.googleClientId);

  readonly token = signal<string | null>(null);
  readonly user = signal<TherpfUser | null>(null);
  readonly isSignedIn = computed(() => !this.enabled || this.token() !== null);

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { token: string | null; user: TherpfUser | null };
        this.token.set(parsed.token);
        this.user.set(parsed.user);
      }
    } catch {
      /* ignore corrupt storage */
    }
  }

  setAuth(token: string, user: TherpfUser): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
    } catch {
      /* session lasts until reload */
    }
    this.token.set(token);
    this.user.set(user);
  }

  signOut(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    this.token.set(null);
    this.user.set(null);
  }
}
