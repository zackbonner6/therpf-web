import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { PATTERNS_UNLOCK_THRESHOLD_DAYS } from '../constants/life-planner';
import { SCREENS } from '../constants/screens';
import { DailyLog, getDailyLogs } from '../core/life-planner.client';
import { SessionStore } from '../core/session.store';

const average = (nums: number[]) => (nums.length ? nums.reduce((s, n) => s + n, 0) / nums.length : 0);

interface DaySummary {
  count: number;
  avgSleep: string;
  avgSteps: string;
  workoutRate: number;
  sampleNote?: string;
}

function summarize(days: DailyLog[]): DaySummary {
  return {
    count: days.length,
    avgSleep: average(days.map((d) => d.sleepHours)).toFixed(1),
    avgSteps: Math.round(average(days.map((d) => d.steps))).toLocaleString(),
    workoutRate: days.length ? Math.round((days.filter((d) => d.workedOut).length / days.length) * 100) : 0,
    sampleNote: days[0]?.note,
  };
}

/**
 * ROADMAP PREVIEW, opt-in only: reachable only from "View Patterns" on Life
 * Planner, itself gated behind tracked days. Never auto-surfaced and never fed
 * into the chat/Blind Spot AI context. Framing is "what tended to show up,"
 * not "this caused that."
 */
@Component({
  selector: 'app-patterns',
  template: `
    <div class="screen patterns-screen">
      <div class="life-planner-header">
        <div>
          <h1>Your Patterns</h1>
          <p class="life-planner-subtitle">
            What tended to show up on good days vs. rough ones — patterns to notice, not conclusions we're drawing for you.
          </p>
        </div>
        <span class="preview-badge">Concept Preview · Sample Data</span>
      </div>

      @if (isLoading()) {
        <div class="life-planner-loading">Looking back over your days…</div>
      } @else if (notEnoughData()) {
        <div class="life-planner-loading">Not enough tracked days yet — keep going.</div>
      } @else {
        <div class="patterns-columns">
          @for (col of columns(); track col.title) {
            <div class="patterns-column" [class]="'patterns-column--' + col.key">
              <div class="patterns-column-header">
                <span class="patterns-column-title">{{ col.title }}</span>
                <span class="patterns-column-count">{{ col.summary.count }} days</span>
              </div>
              <div class="patterns-stat"><span class="patterns-stat-label">Avg. sleep</span><span class="patterns-stat-value">{{ col.summary.avgSleep }}h</span></div>
              <div class="patterns-stat"><span class="patterns-stat-label">Avg. steps</span><span class="patterns-stat-value">{{ col.summary.avgSteps }}</span></div>
              <div class="patterns-stat"><span class="patterns-stat-label">Worked out</span><span class="patterns-stat-value">{{ col.summary.workoutRate }}%</span></div>
              @if (col.summary.sampleNote) {
                <p class="patterns-note">&ldquo;{{ col.summary.sampleNote }}&rdquo;</p>
              }
            </div>
          }
        </div>
      }

      @if (!isLoading() && neutralCount() > 0) {
        <p class="patterns-footnote">{{ neutralCount() }} neutral day{{ neutralCount() === 1 ? '' : 's' }} not shown.</p>
      }

      <div class="life-planner-actions">
        <button type="button" class="btn btn-secondary" (click)="store.goToScreen(SCREENS.LIFE_PLANNER)">Back to Life Planner</button>
      </div>
    </div>
  `,
})
export class PatternsComponent implements OnInit {
  readonly store = inject(SessionStore);
  readonly SCREENS = SCREENS;

  readonly isLoading = signal(true);
  readonly logs = signal<DailyLog[]>([]);

  readonly notEnoughData = computed(() => this.logs().length < PATTERNS_UNLOCK_THRESHOLD_DAYS);
  readonly neutralCount = computed(() => this.logs().filter((d) => d.mood === 'neutral').length);
  readonly columns = computed(() => [
    { key: 'good', title: 'Good Days', summary: summarize(this.logs().filter((d) => d.mood === 'good')) },
    { key: 'rough', title: 'Rough Days', summary: summarize(this.logs().filter((d) => d.mood === 'rough')) },
  ]);

  async ngOnInit(): Promise<void> {
    this.logs.set(await getDailyLogs());
    this.isLoading.set(false);
  }
}
