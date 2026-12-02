import { Component, input } from '@angular/core';

/**
 * Persistent crisis / medical disclaimer footer. Always visible (rendered once
 * in the shell), small and muted, makes the "not therapy" positioning explicit
 * and points to 988. Not a substitute for legal review: have counsel confirm
 * wording before production.
 */
@Component({
  selector: 'app-crisis-disclaimer',
  template: `
    <footer class="crisis-disclaimer" [class.crisis-disclaimer--on-dark]="onDark()" role="contentinfo">
      <div class="crisis-disclaimer__inner">
        <svg
          class="crisis-disclaimer__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <p class="crisis-disclaimer__text">
          <strong>Therpf.ai is not therapy</strong> and does not provide medical or mental health treatment. If you
          are in crisis or having thoughts of suicide, call or text
          <a class="crisis-disclaimer__link" href="tel:988">988</a> or visit
          <a class="crisis-disclaimer__link" href="https://988lifeline.org" target="_blank" rel="noreferrer"
            >988lifeline.org</a
          >.
        </p>
      </div>
    </footer>
  `,
})
export class CrisisDisclaimerComponent {
  readonly onDark = input(false);
}
