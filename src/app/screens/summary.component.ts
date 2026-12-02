import { Component, OnInit, inject, signal } from '@angular/core';
import { SCREENS } from '../constants/screens';
import { ApiService } from '../core/api.service';
import { SessionStore } from '../core/session.store';
import { SessionNotes, loadNotes, saveNotes } from '../core/summary-notes';

const MOODS = [
  { value: 'lighter', label: 'Lighter' },
  { value: 'same', label: 'About the same' },
  { value: 'heavier', label: 'Heavier' },
];

@Component({
  selector: 'app-summary',
  template: `
    <div class="screen summary-screen">
      <h1>Session Summary</h1>
      <p class="summary-subtitle">Level {{ store.honestyLevel() }} · {{ store.messages().length }} messages</p>

      <div class="summary-section">
        <h3>What came up</h3>
        @if (isLoading()) {
          <p>Gathering…</p>
        } @else if (store.summaryContent(); as s) {
          @if (s.isRealSummary) {
            <p>{{ s.keyThemes }}</p>
          } @else {
            <p>{{ s.keyThemes }} Your most recent words:</p>
            <ul class="summary-excerpts">
              @for (t of s.userExcerpts ?? []; track $index) {
                <li>&ldquo;{{ t }}&rdquo;</li>
              }
            </ul>
          }
        }
      </div>

      <div class="summary-section">
        <h3>Your Blind Spot</h3>
        <p>{{ isLoading() ? 'Gathering…' : store.summaryContent()?.blindSpot }}</p>
      </div>

      <div class="summary-section">
        <h3>Next steps</h3>
        @if (store.summaryContent()?.isRealSummary && store.summaryContent()?.nextSteps) {
          <p>{{ store.summaryContent()?.nextSteps }}</p>
        }
        <label class="summary-field">
          <span>One thing I&rsquo;m taking from this</span>
          <textarea rows="2" maxlength="280" placeholder="In your own words…" [value]="notes().takeaway" (input)="update({ takeaway: val($event) })"></textarea>
        </label>
        <label class="summary-field">
          <span>The next step I&rsquo;ll actually take</span>
          <textarea rows="2" maxlength="280" placeholder="Something small and specific" [value]="notes().nextStep" (input)="update({ nextStep: val($event) })"></textarea>
        </label>
        <div class="summary-field">
          <span>How do you feel now?</span>
          <div class="summary-mood-row">
            @for (m of moods; track m.value) {
              <button type="button" class="summary-mood" [class.active]="notes().mood === m.value" [attr.aria-pressed]="notes().mood === m.value" (click)="update({ mood: m.value })">
                {{ m.label }}
              </button>
            }
          </div>
        </div>
        <p class="summary-saved">
          {{ saved() ? 'Saved on this device. It will show in your Journal.' : 'Saved on this device as you type.' }}
        </p>
      </div>

      <div class="summary-actions">
        <button type="button" class="btn btn-secondary" (click)="store.goToScreen(SCREENS.CHAT)">Back to Chat</button>
        <button type="button" class="btn btn-primary" (click)="startNew()">Start New Session</button>
      </div>
      <button type="button" class="btn-text-link" (click)="store.goToScreen(SCREENS.HOME)">← Back to Home</button>
    </div>
  `,
})
export class SummaryComponent implements OnInit {
  readonly store = inject(SessionStore);
  private readonly api = inject(ApiService);
  readonly SCREENS = SCREENS;
  readonly moods = MOODS;

  readonly isLoading = signal(true);
  readonly notes = signal<SessionNotes>(loadNotes(this.store.sessionId()));
  readonly saved = signal(false);

  async ngOnInit(): Promise<void> {
    if (this.store.summaryContent()) {
      this.isLoading.set(false);
      return;
    }
    const summary = await this.api.getSessionSummary({
      sessionId: this.store.sessionId(),
      honestyLevel: this.store.honestyLevel(),
      userMessages: this.store.messages().filter((m) => m.sender === 'user').map((m) => m.text),
      blindSpot: this.store.blindSpotContent(),
    });
    this.store.summaryContent.set(summary);
    this.isLoading.set(false);
  }

  val(e: Event): string {
    return (e.target as HTMLTextAreaElement).value;
  }

  update(patch: Partial<SessionNotes>): void {
    const next = { ...this.notes(), ...patch };
    this.notes.set(next);
    saveNotes(this.store.sessionId(), next);
    this.saved.set(true);
  }

  startNew(): void {
    this.store.resetSession();
    this.store.goToScreen(SCREENS.HOME);
  }
}
