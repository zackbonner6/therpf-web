import { Component, effect, inject, signal } from '@angular/core';
import { SCREENS } from '../constants/screens';
import { fileToSmallDataUrl } from '../core/image-util';
import { SessionStore } from '../core/session.store';
import { latestNote } from '../core/summary-notes';

/**
 * Journal: postcard + widget system (UI Direction v2, slide 7). Everything is
 * entered by the user and stored on this device only (localStorage). Nothing is
 * synced from Fitbit / Apple Health yet, so Sleep and Health are manual.
 */
type WidgetType = 'photo' | 'sleep' | 'health' | 'today' | 'reflection';

interface Task {
  id: string;
  text: string;
  done: boolean;
}

interface Widget {
  id: string;
  type: WidgetType;
  src?: string | null; // photo
  value?: string; // sleep, health
  tasks?: Task[]; // today
}

const STORAGE_KEY = 'therpf-journal-widgets-v2';

const WIDGET_TYPES: { type: WidgetType; label: string }[] = [
  { type: 'photo', label: 'Photo' },
  { type: 'sleep', label: 'Sleep' },
  { type: 'health', label: 'Health' },
  { type: 'today', label: 'Today' },
  { type: 'reflection', label: 'Reflection' },
];

const DEFAULT_WIDGETS: Widget[] = [
  { id: 'w-photo', type: 'photo', src: null },
  { id: 'w-sleep', type: 'sleep', value: '' },
  { id: 'w-health', type: 'health', value: '' },
  { id: 'w-today', type: 'today', tasks: [] },
  { id: 'w-reflection', type: 'reflection' },
];

function loadWidgets(): Widget[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Widget[];
  } catch {
    /* fall through */
  }
  return DEFAULT_WIDGETS;
}

@Component({
  selector: 'app-journal',
  template: `
    <div class="screen journal-screen">
      <div class="journal-header">
        <div>
          <h1>Journal</h1>
          <p>A living view of memories, context, health signals and things you want Therpf to remember.</p>
        </div>
        <div class="journal-add">
          <button type="button" class="deck-pill deck-pill--small" (click)="menuOpen.set(!menuOpen())">+ Add widget</button>
          @if (menuOpen()) {
            <div class="journal-add-menu">
              @for (t of widgetTypes; track t.type) {
                <button type="button" (click)="addWidget(t.type)">{{ t.label }}</button>
              }
            </div>
          }
        </div>
      </div>

      <div class="journal-body">
        @if (photo(); as p) {
          <div class="journal-photo-col">
            <div class="journal-collage">
              <div class="jc-tile jc-tile--olive"></div>
              <div class="jc-tile jc-tile--blue"></div>
              <div class="jc-tile jc-tile--orange"></div>
              <div class="jc-tile jc-tile--sage"></div>
              <button type="button" class="jc-photo" (click)="photoInput.click()">
                @if (p.src) {
                  <img [src]="p.src" alt="Your photo" />
                } @else {
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    <circle cx="32" cy="22" r="13" fill="currentColor" />
                    <path d="M8 62c0-17 10-26 24-26s24 9 24 26z" fill="currentColor" />
                  </svg>
                }
                <span>{{ p.src ? 'CHANGE PHOTO' : 'YOUR PHOTO' }}</span>
              </button>
              <input #photoInput type="file" accept="image/*" hidden (change)="onPhoto(p.id, $event)" />
              @if (photoError()) {
                <p role="alert" class="jc-error">{{ photoError() }}</p>
              }
            </div>
          </div>
        }

        <div class="journal-grid">
          @for (w of others(); track w.id) {
            <div class="journal-widget" [class]="'journal-widget--' + w.type">
              <button type="button" class="journal-widget-remove" aria-label="Remove widget" (click)="removeWidget(w.id)">&times;</button>

              @switch (w.type) {
                @case ('sleep') {
                  <div class="journal-widget-label">Sleep</div>
                  <div class="journal-value-row">
                    <input class="journal-widget-value" placeholder="7h 42m" maxlength="12" [value]="w.value ?? ''" (input)="setValue(w.id, $event)" />
                    @if ((w.value ?? '').trim()) {
                      <div class="journal-bars" aria-hidden="true">
                        @for (h of bars; track $index) {
                          <i [style.height.px]="h"></i>
                        }
                      </div>
                    }
                  </div>
                  <div class="journal-widget-note">Type it in. Sync isn't connected yet.</div>
                }
                @case ('health') {
                  <div class="journal-widget-label">Health</div>
                  <div class="journal-value-row">
                    <input class="journal-widget-value" placeholder="54 bpm" maxlength="12" [value]="w.value ?? ''" (input)="setValue(w.id, $event)" />
                    @if ((w.value ?? '').trim()) {
                      <span class="journal-heart" aria-hidden="true">&hearts;</span>
                    }
                  </div>
                  <div class="journal-widget-note">Fitbit / Apple Health / future integrations</div>
                }
                @case ('today') {
                  <div class="journal-widget-label">Today</div>
                  <div class="journal-widget-big">{{ todayHeadline(w) }}</div>
                  <ul class="journal-tasks">
                    @for (t of w.tasks ?? []; track t.id) {
                      <li>
                        <label>
                          <input type="checkbox" [checked]="t.done" (change)="toggleTask(w.id, t.id)" />
                          <span [class.done]="t.done">{{ t.text }}</span>
                        </label>
                      </li>
                    }
                  </ul>
                  <div class="journal-task-add">
                    <input placeholder="Add a thing to do" maxlength="80" (keydown.enter)="addTask(w.id, $event)" />
                  </div>
                }
                @case ('reflection') {
                  <div class="journal-widget-label">Reflection</div>
                  <div class="journal-widget-big">{{ note?.takeaway || 'What changed this week?' }}</div>
                  <div class="journal-widget-note">
                    {{ note?.nextStep ? 'Next step: ' + note?.nextStep : 'Finish a conversation and add a takeaway on the summary.' }}
                  </div>
                  <button type="button" class="deck-pill deck-pill--small journal-open" (click)="openReflection()">
                    {{ store.sessionId() ? 'Open summary' : 'Start a conversation' }}
                  </button>
                }
              }
            </div>
          }
        </div>
      </div>

      <button type="button" class="btn-text-link journal-back" (click)="store.goToScreen(SCREENS.HOME)">&larr; Back</button>
    </div>
  `,
})
export class JournalComponent {
  readonly store = inject(SessionStore);
  readonly SCREENS = SCREENS;
  readonly widgetTypes = WIDGET_TYPES;
  readonly bars = [10, 18, 26, 14, 30, 22, 34, 20, 28, 16];
  readonly note = latestNote();

  readonly widgets = signal<Widget[]>(loadWidgets());
  readonly menuOpen = signal(false);
  readonly photoError = signal<string | null>(null);

  readonly photo = () => this.widgets().find((w) => w.type === 'photo') ?? null;
  readonly others = () => this.widgets().filter((w) => w.type !== 'photo');

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.widgets()));
      } catch {
        /* storage full or unavailable: changes last until reload */
      }
    });
  }

  private patch(id: string, change: Partial<Widget>): void {
    this.widgets.update((ws) => ws.map((w) => (w.id === id ? { ...w, ...change } : w)));
  }

  private find(id: string): Widget | undefined {
    return this.widgets().find((w) => w.id === id);
  }

  addWidget(type: WidgetType): void {
    const base = DEFAULT_WIDGETS.find((w) => w.type === type);
    if (base) this.widgets.update((ws) => [...ws, { ...structuredClone(base), id: `w-${type}-${Date.now()}` }]);
    this.menuOpen.set(false);
  }

  removeWidget(id: string): void {
    this.widgets.update((ws) => ws.filter((w) => w.id !== id));
  }

  async onPhoto(id: string, e: Event): Promise<void> {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      this.patch(id, { src: await fileToSmallDataUrl(file, 400) });
      this.photoError.set(null);
    } catch (err) {
      this.photoError.set((err as Error).message);
    }
  }

  setValue(id: string, e: Event): void {
    this.patch(id, { value: (e.target as HTMLInputElement).value });
  }

  todayHeadline(w: Widget): string {
    const tasks = w.tasks ?? [];
    const open = tasks.filter((t) => !t.done).length;
    return tasks.length === 0 ? 'Nothing yet' : `${open} thing${open === 1 ? '' : 's'} to do`;
  }

  toggleTask(widgetId: string, taskId: string): void {
    const w = this.find(widgetId);
    if (!w) return;
    this.patch(widgetId, { tasks: (w.tasks ?? []).map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) });
  }

  addTask(widgetId: string, e: Event): void {
    const input = e.target as HTMLInputElement;
    const text = input.value.trim();
    const w = this.find(widgetId);
    if (!text || !w) return;
    this.patch(widgetId, { tasks: [...(w.tasks ?? []), { id: `${Date.now()}`, text, done: false }] });
    input.value = '';
  }

  openReflection(): void {
    this.store.goToScreen(this.store.sessionId() ? SCREENS.SUMMARY : SCREENS.HONESTY_SELECTION);
  }
}
