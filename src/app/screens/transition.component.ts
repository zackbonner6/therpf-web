import { Component, inject } from '@angular/core';
import { SessionStore } from '../core/session.store';

/**
 * The ceremonial beat between picking a level and entering the conversation.
 * The sessionId is minted here (beginSession), not on Honesty Selection.
 * Microcopy is exact, from Bryson's UI direction deck. Don't reword it.
 */
@Component({
  selector: 'app-transition',
  template: `
    <div class="screen transition-screen">
      <div class="transition-card">
        <img src="images/therpf-logo-transparent.png" alt="Therpf" class="transition-logo" />
        <h1>Ready to start your conversation?</h1>
        <p class="transition-subtext">Therpf remembers what matters — not everything you&rsquo;ve said.</p>
        <button type="button" class="btn-select-level" (click)="store.beginSession()">Start Conversation</button>
        <p class="transition-caption">Temporary session memory can be summarized as the conversation grows.</p>
      </div>
    </div>
  `,
})
export class TransitionComponent {
  readonly store = inject(SessionStore);
}
