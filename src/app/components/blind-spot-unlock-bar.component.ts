import { Component, inject } from '@angular/core';
import { SessionStore } from '../core/session.store';

/**
 * Blind Spot control docked at the bottom of Chat. Deliberately NO countdown:
 * the backend only offers one once a pattern is detected AND verified, which
 * can take several sessions. The button is enabled solely because the server
 * said so (show_blindspot_button).
 */
@Component({
  selector: 'app-blind-spot-unlock-bar',
  template: `
    <div class="blindspot-bar">
      <div class="blindspot-progress">
        <div class="blindspot-progress-label">
          @if (store.blindSpotUnlocked()) {
            Therpf noticed something worth showing you
          } @else {
            Blind Spot appears only when a real pattern shows up
          }
        </div>
      </div>
      <button
        type="button"
        class="btn-blindspot"
        [disabled]="!store.blindSpotUnlocked() || store.isAiResponding()"
        [title]="store.blindSpotUnlocked() ? 'Reveal your Blind Spot' : 'Keep talking: this only unlocks when a verified pattern exists'"
        (click)="store.revealBlindSpot()"
      >
        {{ store.blindSpotUnlocked() ? '🔓 Reveal Blind Spot' : '🔒 Blind Spot' }}
      </button>
    </div>
  `,
})
export class BlindSpotUnlockBarComponent {
  readonly store = inject(SessionStore);
}
