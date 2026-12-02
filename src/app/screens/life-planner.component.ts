import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { PATTERNS_UNLOCK_THRESHOLD_DAYS } from '../constants/life-planner';
import { SCREENS } from '../constants/screens';
import {
  CalendarEvent,
  CalorieSummary,
  DailyLog,
  EmailSummary,
  JournalEntry,
  SchoolTask,
  SleepSummary,
  StepsSummary,
  getCalorieSummary,
  getDailyLogs,
  getEmailSummary,
  getJournalEntries,
  getSchoolTasks,
  getSleepSummary,
  getStepsSummary,
  getUpcomingEvents,
} from '../core/life-planner.client';
import { SessionStore } from '../core/session.store';

/**
 * ROADMAP PREVIEW, not part of the current MVP flow. Everything renders from
 * life-planner.client.ts mock data (see that file for real-integration notes).
 */
@Component({
  selector: 'app-life-planner',
  template: `
    <div class="screen life-planner-screen">
      <div class="life-planner-header">
        <div>
          <h1>Your Life Planner</h1>
          <p class="life-planner-subtitle">Sleep, movement, journaling, and your day, all in one place.</p>
        </div>
        <span class="preview-badge">Concept Preview · Sample Data</span>
      </div>

      @if (isLoading()) {
        <div class="life-planner-loading">Loading your day…</div>
      } @else {
        <div class="life-planner-body">
          <section class="lp-section">
            <h2 class="lp-section-title">Health</h2>
            <div class="lp-card-grid">
              <div class="lp-card">
                <div class="lp-card-label">Sleep</div>
                <div class="lp-card-value">{{ sleep()?.hoursSlept }}h</div>
                <div class="lp-card-meta">{{ sleep()?.bedtime }} – {{ sleep()?.wakeTime }} · {{ sleep()?.quality }}</div>
              </div>
              <div class="lp-card">
                <div class="lp-card-label">Steps</div>
                <div class="lp-card-value">{{ steps()?.steps?.toLocaleString() }}</div>
                <div class="lp-card-progress-track"><div class="lp-card-progress-fill" [style.width.%]="stepsPct()"></div></div>
                <div class="lp-card-meta">Goal: {{ steps()?.goal?.toLocaleString() }}</div>
              </div>
              <div class="lp-card">
                <div class="lp-card-label">Calories</div>
                <div class="lp-card-value">{{ calories()?.caloriesConsumed }}</div>
                <div class="lp-card-progress-track"><div class="lp-card-progress-fill" [style.width.%]="caloriesPct()"></div></div>
                <div class="lp-card-meta">Goal: {{ calories()?.goal }} cal</div>
              </div>
            </div>
          </section>

          <section class="lp-section">
            <h2 class="lp-section-title">Journal (from your chats)</h2>
            <div class="lp-journal-list">
              @for (entry of journalEntries(); track entry.id) {
                <div class="lp-journal-entry">
                  <div class="lp-journal-entry-header">
                    <span class="lp-journal-date">{{ entry.date }}</span>
                    <span class="level-tag">Level {{ entry.honestyLevel }}</span>
                    <span class="lp-journal-mood">{{ entry.mood }}</span>
                  </div>
                  <p class="lp-journal-excerpt">&ldquo;{{ entry.excerpt }}&rdquo;</p>
                </div>
              }
            </div>
          </section>

          <section class="lp-section">
            <h2 class="lp-section-title">Today</h2>
            <div class="lp-card-grid lp-card-grid--three">
              <div class="lp-card lp-list-card">
                <div class="lp-card-label">Upcoming</div>
                <ul class="lp-inline-list">
                  @for (event of events(); track event.id) {
                    <li><span>{{ event.title }}</span><span class="lp-list-meta">{{ event.time }}</span></li>
                  }
                </ul>
              </div>
              <div class="lp-card">
                <div class="lp-card-label">Email</div>
                <div class="lp-card-value">{{ email()?.unreadCount }}</div>
                <div class="lp-card-meta">unread · {{ email()?.flaggedCount }} flagged</div>
              </div>
              <div class="lp-card lp-list-card">
                <div class="lp-card-label">Schoolwork</div>
                <ul class="lp-inline-list">
                  @for (task of tasks(); track task.id) {
                    <li><span>{{ task.title }}</span><span class="lp-list-meta">{{ task.dueDate }}</span></li>
                  }
                </ul>
              </div>
            </div>
          </section>

          <section class="lp-section">
            <h2 class="lp-section-title">Patterns</h2>
            <div class="lp-patterns-bar">
              <div class="lp-patterns-progress">
                <div class="blindspot-progress-label">{{ patternsLabel() }}</div>
                <div
                  class="blindspot-progress-track"
                  role="progressbar"
                  [attr.aria-valuenow]="dailyLogs().length"
                  aria-valuemin="0"
                  [attr.aria-valuemax]="threshold"
                  aria-label="Patterns unlock progress"
                >
                  <div class="blindspot-progress-fill" [style.width.%]="patternsPct()"></div>
                </div>
              </div>
              <button
                type="button"
                class="btn-blindspot"
                [disabled]="!patternsUnlocked()"
                [title]="patternsUnlocked() ? 'View your Patterns' : 'Keep tracking: ' + patternsRemaining() + ' more day(s) needed'"
                (click)="store.goToScreen(SCREENS.PATTERNS)"
              >
                {{ patternsUnlocked() ? '🔓 View Patterns' : '🔒 Patterns' }}
              </button>
            </div>
          </section>
        </div>
      }

      <div class="life-planner-actions">
        <button type="button" class="btn btn-secondary" (click)="store.goToScreen(SCREENS.HOME)">Back to Home</button>
        <button type="button" class="btn btn-primary" disabled title="Coming soon">Connect Accounts (Coming Soon)</button>
      </div>
    </div>
  `,
})
export class LifePlannerComponent implements OnInit {
  readonly store = inject(SessionStore);
  readonly SCREENS = SCREENS;
  readonly threshold = PATTERNS_UNLOCK_THRESHOLD_DAYS;

  readonly isLoading = signal(true);
  readonly sleep = signal<SleepSummary | null>(null);
  readonly steps = signal<StepsSummary | null>(null);
  readonly calories = signal<CalorieSummary | null>(null);
  readonly journalEntries = signal<JournalEntry[]>([]);
  readonly events = signal<CalendarEvent[]>([]);
  readonly email = signal<EmailSummary | null>(null);
  readonly tasks = signal<SchoolTask[]>([]);
  readonly dailyLogs = signal<DailyLog[]>([]);

  readonly patternsRemaining = computed(() => Math.max(0, this.threshold - this.dailyLogs().length));
  readonly patternsUnlocked = computed(() => this.patternsRemaining() === 0);
  readonly patternsPct = computed(() => Math.min(100, (this.dailyLogs().length / this.threshold) * 100));
  readonly stepsPct = computed(() => {
    const s = this.steps();
    return s ? Math.min(100, (s.steps / s.goal) * 100) : 0;
  });
  readonly caloriesPct = computed(() => {
    const c = this.calories();
    return c ? Math.min(100, (c.caloriesConsumed / c.goal) * 100) : 0;
  });
  readonly patternsLabel = computed(() => {
    const r = this.patternsRemaining();
    return this.patternsUnlocked()
      ? 'Patterns unlocked — see what tends to show up on good days vs. rough ones'
      : `${r} more tracked day${r === 1 ? '' : 's'} to unlock Patterns`;
  });

  async ngOnInit(): Promise<void> {
    const [sleep, steps, calories, journal, events, email, tasks, logs] = await Promise.all([
      getSleepSummary(),
      getStepsSummary(),
      getCalorieSummary(),
      getJournalEntries(),
      getUpcomingEvents(),
      getEmailSummary(),
      getSchoolTasks(),
      getDailyLogs(),
    ]);
    this.sleep.set(sleep);
    this.steps.set(steps);
    this.calories.set(calories);
    this.journalEntries.set(journal);
    this.events.set(events);
    this.email.set(email);
    this.tasks.set(tasks);
    this.dailyLogs.set(logs);
    this.isLoading.set(false);
  }
}
