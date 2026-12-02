import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { LEVELS, roundLevel } from '../constants/levels';
import { SCREENS } from '../constants/screens';
import { JournalService } from '../core/journal.service';
import { SessionStore } from '../core/session.store';

const MOOD_OPTIONS = [
  { value: 'good', emoji: '🙂', label: 'Good' },
  { value: 'neutral', emoji: '😐', label: 'Neutral' },
  { value: 'rough', emoji: '😞', label: 'Rough' },
];

/**
 * The lobby. Built around Reflect (chat + Blind Spot) as the one real product,
 * plus real on-device check-in/streak data. Life Planner is a roadmap preview
 * reachable from the footer link, not a dashboard.
 */
@Component({
  selector: 'app-home',
  template: `
    <div class="screen home-screen home-screen--focused">
      <header class="deck-hero">
        <img class="deck-logo" src="images/therpf-logo-transparent.png" alt="Therpf" />
        <h1 class="deck-headline">Talk to the version of honesty you need.</h1>
        <p class="deck-sub">Not real therapy &mdash; just radically honest self-insight.</p>
      </header>

      <div class="deck-home-grid">
        <section class="deck-card deck-start">
          <div class="deck-eyebrow">{{ store.hasActiveSession() ? 'In progress' : 'Start here' }}</div>
          <h2>{{ store.hasActiveSession() ? 'Continue your conversation' : 'Start a conversation' }}</h2>
          <p>
            @if (store.hasActiveSession()) {
              {{ level().shortTitle }}. {{ exchangeLabel() }} so far.
            } @else {
              Choose honesty, then enter the conversation.
            }
          </p>
          @if (store.hasActiveSession() && store.blindSpotUnlocked() && !store.blindSpotRevealed()) {
            <span class="home-blindspot-flag">Blind Spot ready to reveal</span>
          }
          <button type="button" class="deck-pill" (click)="begin()">
            {{ store.hasActiveSession() ? 'Continue' : 'Begin' }}
          </button>
        </section>

        <section class="deck-card deck-journal">
          <div class="deck-journal-head">
            <div>
              <h2>Access Journal</h2>
              <p>Your reflection, life context and connected signals in one place.</p>
            </div>
            <button type="button" class="deck-pill deck-pill--small" (click)="store.goToScreen(SCREENS.JOURNAL)">Open journal</button>
          </div>
          <div class="deck-journal-body">
            <div class="deck-polaroids" aria-hidden="true">
              <i class="deck-thumb deck-thumb--0"></i>
              <i class="deck-thumb deck-thumb--1"></i>
              <i class="deck-thumb deck-thumb--2"></i>
            </div>
            <div class="deck-tiles">
              <div class="deck-tile"><span>Sleep</span><b>&mdash;</b><i>add in Journal</i></div>
              <div class="deck-tile"><span>Heart</span><b>&mdash;</b><i>add in Journal</i></div>
              <div class="deck-tile"><span>Streak</span><b>{{ streakLabel() }}</b><i>on this device</i></div>
              <div class="deck-tile"><span>Photos</span><b>&mdash;</b><i>add in Journal</i></div>
            </div>
          </div>
        </section>
      </div>

      <!-- Quick Check-In: real, on-device data -->
      <div class="home-checkin-card">
        @if (journal.isLoaded()) {
          @if (journal.hasCheckedInToday()) {
            <p class="home-checkin-done">
              ✅ You checked in today.
              <span class="home-checkin-done-meta">Saved on this device — see &ldquo;Export Journal&rdquo; below to back it up.</span>
            </p>
          } @else {
            <div class="home-checkin-label">Quick check-in — how&rsquo;s today?</div>
            <div class="home-mood-row">
              @for (option of moods; track option.value) {
                <button type="button" class="home-mood-btn" [class.selected]="selectedMood() === option.value" (click)="selectedMood.set(option.value)">
                  <span class="home-mood-emoji">{{ option.emoji }}</span>
                  {{ option.label }}
                </button>
              }
            </div>
            @if (selectedMood()) {
              <div class="home-checkin-note-row">
                <input type="text" class="home-checkin-note-input" placeholder="One line, optional…" maxlength="140" [value]="note()" (input)="onNote($event)" />
                <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveCheckin()">
                  {{ saving() ? 'Saving…' : 'Save' }}
                </button>
              </div>
            }
          }
        }
      </div>

      <div class="home-footer-row">
        <button type="button" class="btn-text-link home-export-link" (click)="exportJournal()">Export Journal (download your data)</button>
        <button type="button" class="btn-text-link home-lifeplanner-link" (click)="store.goToScreen(SCREENS.LIFE_PLANNER)">
          Sleep, steps, and more — preview Life Planner →
        </button>
      </div>
    </div>
  `,
})
export class HomeComponent implements OnInit {
  readonly store = inject(SessionStore);
  readonly journal = inject(JournalService);
  readonly SCREENS = SCREENS;
  readonly moods = MOOD_OPTIONS;

  readonly selectedMood = signal<string | null>(null);
  readonly note = signal('');
  readonly saving = signal(false);

  readonly level = computed(() => LEVELS[roundLevel(this.store.honestyLevel())]);
  readonly exchangeLabel = computed(() => {
    const n = this.store.exchangeCount();
    return `${n} exchange${n === 1 ? '' : 's'}`;
  });
  readonly streakLabel = computed(() => {
    const s = this.journal.streak();
    return s > 0 ? `${s} day${s === 1 ? '' : 's'}` : '0 days';
  });

  ngOnInit(): void {
    void this.journal.loadCheckins();
  }

  begin(): void {
    this.store.goToScreen(this.store.hasActiveSession() ? SCREENS.CHAT : SCREENS.HONESTY_SELECTION);
  }

  onNote(e: Event): void {
    this.note.set((e.target as HTMLInputElement).value);
  }

  async saveCheckin(): Promise<void> {
    const mood = this.selectedMood();
    if (!mood) return;
    this.saving.set(true);
    await this.journal.recordCheckin({ mood, note: this.note(), honestyLevel: this.store.honestyLevel() });
    this.saving.set(false);
  }

  async exportJournal(): Promise<void> {
    const data = await this.journal.exportJournal();
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `therpf-journal-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}
