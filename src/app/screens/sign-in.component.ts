import { Component, ElementRef, NgZone, OnInit, inject, signal, viewChild } from '@angular/core';
import { SCREENS } from '../constants/screens';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { SessionStore } from '../core/session.store';

const GIS_SRC = 'https://accounts.google.com/gsi/client';

interface GoogleIdentity {
  accounts: {
    id: {
      initialize(cfg: { client_id: string; callback: (r: { credential: string }) => void }): void;
      renderButton(el: HTMLElement, opts: Record<string, string>): void;
    };
  };
}

function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as unknown as { google?: GoogleIdentity }).google?.accounts?.id) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => reject(new Error('Could not load Google sign-in.')));
    if (!existing) {
      script.src = GIS_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

@Component({
  selector: 'app-sign-in',
  template: `
    <div class="screen transition-screen">
      <img src="images/therpf-logo-transparent.png" alt="Therpf" style="height: 40px; margin-bottom: 24px" />
      <h1>Sign in to continue</h1>
      <p>Your conversations stay tied to your account.</p>
      <div #googleButton style="display: flex; justify-content: center; margin: 24px 0"></div>
      @if (error()) {
        <p role="alert">{{ error() }}</p>
      }
    </div>
  `,
})
export class SignInComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly store = inject(SessionStore);
  private readonly zone = inject(NgZone);
  private readonly button = viewChild.required<ElementRef<HTMLElement>>('googleButton');

  readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    if (!this.auth.enabled) {
      this.store.goToScreen(SCREENS.HOME);
      return;
    }
    try {
      await loadGoogleScript();
      const google = (window as unknown as { google: GoogleIdentity }).google;
      google.accounts.id.initialize({
        client_id: this.auth.googleClientId,
        callback: ({ credential }) =>
          this.zone.run(async () => {
            try {
              const { token, user } = await this.api.signInWithGoogle(credential);
              this.auth.setAuth(token, user);
              this.store.goToScreen(SCREENS.HOME);
            } catch (e) {
              this.error.set((e as Error).message);
            }
          }),
      });
      google.accounts.id.renderButton(this.button().nativeElement, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
      });
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }
}
