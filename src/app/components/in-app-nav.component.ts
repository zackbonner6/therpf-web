import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { SCREENS } from '../constants/screens';
import { SessionStore } from '../core/session.store';
import { ACCENTS, Mode, THEMES, ThemeService } from '../core/theme.service';

const REFLECT_PATHS: string[] = [SCREENS.HONESTY_SELECTION, SCREENS.TRANSITION, SCREENS.CHAT, SCREENS.BLIND_SPOT, SCREENS.SUMMARY];
const LIFE_PLANNER_PATHS: string[] = [SCREENS.LIFE_PLANNER, SCREENS.PATTERNS];

/** Persistent nav on every boxed screen. The logo goes out to the marketing page, not Home. */
@Component({
  selector: 'app-in-app-nav',
  template: `
    <div class="in-app-nav">
      <div class="in-app-nav-inner">
        <button type="button" class="in-app-nav-logo" (click)="go(SCREENS.WELCOME)" aria-label="Back to Therpf.ai marketing site">
          <img src="images/therpf-logo-transparent.png" alt="Therpf.ai" />
        </button>

        <div class="in-app-nav-tabs" role="tablist">
          <button type="button" role="tab" class="in-app-nav-tab" [class.active]="isHome()" [attr.aria-selected]="isHome()" (click)="go(SCREENS.HOME)">Home</button>
          <button type="button" role="tab" class="in-app-nav-tab" [class.active]="isReflect()" [attr.aria-selected]="isReflect()" (click)="goToReflect()">Reflect</button>
          <button type="button" role="tab" class="in-app-nav-tab" [class.active]="isLifePlanner()" [attr.aria-selected]="isLifePlanner()" (click)="go(SCREENS.LIFE_PLANNER)">Life Planner</button>
        </div>

        <div class="in-app-nav-actions">
          <div class="theme-picker">
            <button type="button" class="theme-toggle-btn" (click)="menuOpen.set(!menuOpen())" aria-haspopup="true" [attr.aria-expanded]="menuOpen()">
              <span class="theme-swatch-dot" [style.background-color]="theme.accent() || 'var(--primary-color)'" aria-hidden="true"></span>
              {{ activeLabel() }}
            </button>

            @if (menuOpen()) {
              <div class="theme-picker-menu theme-panel" role="dialog" aria-label="Appearance">
                <div class="theme-panel-label">Mode</div>
                <div class="theme-mode-row">
                  @for (t of THEMES; track t.id) {
                    <button type="button" class="theme-mode-btn" [class.active]="t.id === theme.mode()" [attr.aria-pressed]="t.id === theme.mode()" (click)="theme.setMode(t.id)">
                      <span class="theme-swatch-dot" [style.background-color]="t.swatch" aria-hidden="true"></span>
                      {{ t.label }}
                    </button>
                  }
                </div>

                <div class="theme-panel-label">Accent color</div>
                <div class="theme-accent-row">
                  @for (a of ACCENTS; track a.id) {
                    <button
                      type="button"
                      class="theme-accent-dot"
                      [class.active]="theme.accent() === a.color"
                      [attr.aria-pressed]="theme.accent() === a.color"
                      [title]="a.label"
                      [attr.aria-label]="a.label"
                      [style.background-color]="a.color"
                      (click)="theme.setAccent(a.color)"
                    ></button>
                  }
                  <label class="theme-accent-custom" title="Pick any color">
                    <input type="color" [value]="theme.accent() || '#7c6bd6'" (input)="onCustomAccent($event)" aria-label="Custom accent color" />
                    <span>Custom</span>
                  </label>
                </div>
                <div class="theme-panel-foot">
                  <span>Colors auto-adjust so text stays readable.</span>
                  @if (theme.accent()) {
                    <button type="button" class="btn-text-link" (click)="theme.resetAccent()">Reset</button>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class InAppNavComponent {
  readonly SCREENS = SCREENS;
  readonly THEMES = THEMES;
  readonly ACCENTS = ACCENTS;

  private readonly router = inject(Router);
  private readonly session = inject(SessionStore);
  readonly theme = inject(ThemeService);
  readonly menuOpen = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.url.split(/[?#]/)[0]),
    ),
    { initialValue: '' },
  );

  isHome = () => this.url() === SCREENS.HOME;
  isReflect = () => REFLECT_PATHS.includes(this.url());
  isLifePlanner = () => LIFE_PLANNER_PATHS.includes(this.url());
  activeLabel = () => THEMES.find((t) => t.id === this.theme.mode())?.label ?? 'Theme';

  go(path: string): void {
    this.session.goToScreen(path);
  }

  /** Resume an in-progress session rather than restarting. */
  goToReflect(): void {
    this.go(this.session.sessionId() ? SCREENS.CHAT : SCREENS.HONESTY_SELECTION);
  }

  onCustomAccent(e: Event): void {
    this.theme.setAccent((e.target as HTMLInputElement).value);
  }
}

// Re-exported so the type is visible to consumers that need it.
export type { Mode };
