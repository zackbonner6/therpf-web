import { Component, computed, inject } from '@angular/core';
import { LEVELS, roundLevel } from '../constants/levels';
import { SCREENS } from '../constants/screens';
import { SessionStore } from '../core/session.store';

const TICK_LABELS = ['Comforting', 'Gentle', 'Balanced', 'Direct', 'Brutal'];
// Backend accepts 1.0-5.0 in 0.5 steps.
const TICKS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

@Component({
  selector: 'app-honesty-selection',
  template: `
    <div class="screen honesty-screen" [class]="'theme-level-' + whole()">
      <h1>Define your level of honesty.</h1>
      <p class="description">Choose how direct you want this conversation to be.</p>
      <p class="honesty-level-name">{{ level().title }}@if (!isWhole()) { · {{ store.honestyLevel() }} }</p>

      <div class="preview-chat-container">
        <p class="preview-message">&ldquo;{{ level().preview }}&rdquo;</p>
      </div>

      <div class="slider-container">
        <input
          type="range"
          min="1"
          max="5"
          step="0.5"
          class="slider"
          aria-label="Honesty level"
          [value]="store.honestyLevel()"
          (input)="onSlide($event)"
        />
        <div class="slider-ticks" aria-hidden="true">
          @for (v of ticks; track v) {
            <span class="tick" [class.tick--whole]="isInt(v)" [class.tick--half]="!isInt(v)" [class.active]="store.honestyLevel() === v" [style.--pos]="(v - 1) / 4">
              @if (isInt(v)) {
                <b>{{ v }}</b>
                {{ labels[v - 1] }}
              }
            </span>
          }
        </div>
      </div>

      <button type="button" class="btn-select-level" (click)="store.goToScreen(SCREENS.TRANSITION)">Continue</button>
    </div>
  `,
})
export class HonestySelectionComponent {
  readonly store = inject(SessionStore);
  readonly SCREENS = SCREENS;
  readonly ticks = TICKS;
  readonly labels = TICK_LABELS;

  readonly whole = computed(() => roundLevel(this.store.honestyLevel()));
  readonly level = computed(() => LEVELS[this.whole()]);
  readonly isWhole = computed(() => Number.isInteger(this.store.honestyLevel()));

  isInt = (v: number) => Number.isInteger(v);

  onSlide(e: Event): void {
    this.store.setHonestyLevel(Number((e.target as HTMLInputElement).value));
  }
}
