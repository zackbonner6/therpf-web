import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { SCREENS } from '../constants/screens';
import { ApiService } from '../core/api.service';
import { SessionStore } from '../core/session.store';

@Component({
  selector: 'app-blind-spot',
  template: `
    <div class="screen blindspot-screen">
      <div class="blindspot-eyebrow">■ Blind Spot Reveal</div>
      <h1>
        @if (isLoading()) {
          Analyzing your session…
        } @else if (error()) {
          @if (notReady()) { Nothing to show yet } @else { Something went wrong }
        } @else {
          Something you're missing
        }
      </h1>

      <div class="blindspot-content-card">
        @if (isLoading()) {
          <p>Looking back over what you shared to surface a pattern…</p>
        } @else if (error()) {
          @if (notReady()) {
            <p>
              Therpf hasn&rsquo;t seen a pattern repeat enough to call it a Blind Spot yet. That&rsquo;s on purpose: it
              only shows one when it&rsquo;s earned. Keep talking and it will appear when there&rsquo;s something real.
            </p>
          } @else {
            <p>Couldn&rsquo;t load a Blind Spot right now. {{ error() }}</p>
          }
        } @else {
          <p>{{ store.blindSpotContent()?.insight }}</p>
          <div class="blindspot-why-card">
            <div class="blindspot-why-label">Why this appeared</div>
            <p class="blindspot-why-text">Repetition across recent turns &mdash; not a timer, and never a single message.</p>
          </div>
        }
      </div>

      <div class="blindspot-screen-actions">
        <button type="button" class="btn btn-secondary" (click)="store.goToScreen(SCREENS.CHAT)">Back to Chat</button>
        <button type="button" class="btn btn-primary" [disabled]="isLoading()" (click)="store.goToScreen(SCREENS.SUMMARY)">
          {{ error() ? 'Continue to Summary' : 'Reflect on this' }}
        </button>
      </div>
    </div>
  `,
})
export class BlindSpotComponent implements OnInit {
  readonly store = inject(SessionStore);
  private readonly api = inject(ApiService);
  readonly SCREENS = SCREENS;

  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  /** The backend answers 400 when there is simply nothing verified to show yet. */
  readonly notReady = computed(() => !!this.error()?.includes('(400)'));

  async ngOnInit(): Promise<void> {
    if (this.store.blindSpotContent()) {
      this.isLoading.set(false);
      return;
    }
    const id = this.store.sessionId();
    try {
      this.store.blindSpotContent.set(await this.api.getBlindSpotInsight(id as string));
    } catch (e) {
      this.error.set((e as Error).message);
      this.store.markBlindSpotUnavailable();
    }
    this.isLoading.set(false);
  }
}
