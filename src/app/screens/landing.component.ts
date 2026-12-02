import { Component, computed, inject, signal } from '@angular/core';
import { CrisisDisclaimerComponent } from '../components/crisis-disclaimer.component';
import { LEVELS } from '../constants/levels';
import { SCREENS } from '../constants/screens';
import { SessionStore } from '../core/session.store';

interface PricingPlan {
  title: string;
  price: string;
  period: string;
  blurb: string;
  features: string[];
  variant: 'primary' | 'secondary';
  popular?: boolean;
}

/**
 * Marketing landing page (full width, outside the app shell). Most CTAs enter
 * the Home lobby. The Experience slider's "Begin a Session" skips ahead to
 * Honesty Selection with that level dialed in. Pricing buttons are placeholders
 * until real billing (Stripe or similar) exists.
 */
@Component({
  selector: 'app-landing',
  imports: [CrisisDisclaimerComponent],
  template: `
    <div class="landing-page">
      <header class="landing-header">
        <div class="landing-container">
          <a href="#landing-hero" class="landing-logo-link" (click)="$event.preventDefault()">
            <img src="images/therpf-logo-transparent.png" alt="Therpf.ai" class="landing-logo-img" />
          </a>
          <nav class="landing-nav">
            <ul>
              <li><a href="#how-it-works" (click)="scrollTo('how-it-works', $event)">How It Works</a></li>
              <li><a href="#landing-experience" (click)="scrollTo('landing-experience', $event)">The Experience</a></li>
              <li><a href="#testimonials" (click)="scrollTo('testimonials', $event)">Testimonials</a></li>
              <li><a href="#pricing" (click)="scrollTo('pricing', $event)">Pricing</a></li>
            </ul>
          </nav>
          <button type="button" class="btn btn-primary" (click)="enterApp()">Begin Session</button>
        </div>
      </header>

      <main>
        <section id="landing-hero">
          <div class="landing-container">
            <h1>Talk to the version of honesty you need.</h1>
            <p>Not real therapy &mdash; just radically honest self-insight.</p>
            <div class="landing-hero-buttons">
              <button type="button" class="btn btn-primary" (click)="enterApp()">Begin</button>
              <a href="#how-it-works" class="btn btn-secondary" (click)="scrollTo('how-it-works', $event)">Learn More</a>
            </div>
          </div>
        </section>

        <section id="how-it-works">
          <div class="landing-container">
            <div class="landing-section-header">
              <h2>Your Insight Engine</h2>
              <p>A simple, direct, and powerful process for self-discovery.</p>
            </div>
            <div class="landing-steps-grid">
              <div class="landing-step-card">
                <div class="landing-step-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v12m-3-9l-3 3-3-3m12 6l-3-3 3-3" />
                  </svg>
                </div>
                <h3>1. Set Your Honesty Level</h3>
                <p>You&rsquo;re in control. Choose the intensity of insight you&rsquo;re ready for, from a gentle reflection to a radically honest lens.</p>
              </div>
              <div class="landing-step-card">
                <div class="landing-step-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3>2. Engage the AI</h3>
                <p>Engage with an AI built on proven psychological principles to challenge your patterns and narratives.</p>
              </div>
              <div class="landing-step-card">
                <div class="landing-step-icon">
                  <svg fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6a7.5 7.5 0 100 15 7.5 7.5 0 000-15zM21 21l-5.197-5.197" />
                  </svg>
                </div>
                <h3>3. Achieve Profound Insight</h3>
                <p>Discover your own breakthroughs. Therpf helps you identify core patterns, giving you the clarity to grow.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="landing-experience" [class]="'theme-level-' + previewLevel()">
          <div class="landing-container">
            <div class="landing-section-header">
              <h2>The Therpf Experience: Dynamic Honesty</h2>
              <p>You&rsquo;re in the driver&rsquo;s seat. Use the slider to preview how Therpf&rsquo;s personality adapts to the level of honesty you&rsquo;re ready for.</p>
            </div>
            <div class="landing-experience-card">
              <h3>{{ level().title }}</h3>
              <p class="landing-experience-description">{{ level().description }}</p>
              <p class="landing-experience-preview">&ldquo;{{ level().preview }}&rdquo;</p>
              <div class="landing-experience-slider-container">
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  class="landing-experience-slider"
                  aria-label="Preview honesty level"
                  [value]="previewLevel()"
                  (input)="onPreview($event)"
                />
              </div>
              <button type="button" class="btn btn-primary landing-experience-cta" (click)="beginSessionAtLevel(previewLevel())">Begin a Session</button>
            </div>
          </div>
        </section>

        <section id="testimonials">
          <div class="landing-container">
            <div class="landing-section-header">
              <h2>What Users Are Discovering</h2>
              <p>Don&rsquo;t just take our word for it. Here&rsquo;s how people are using Therpf to find their own clarity.</p>
            </div>
            <div class="landing-testimonials-grid">
              <div class="landing-testimonial-card">
                <p class="landing-testimonial-quote">&ldquo;It&rsquo;s not therapy, it&rsquo;s a mirror. Level 2 helped me gently untangle my thoughts. Level 4 showed me the knots I didn&rsquo;t even know were there.&rdquo;</p>
                <p class="landing-testimonial-author">Alex R. <span>Student</span></p>
              </div>
              <div class="landing-testimonial-card">
                <p class="landing-testimonial-quote">&ldquo;I don&rsquo;t have time to wait for someone else to give me answers. Therpf lets me find them at my own speed. The control is the best part.&rdquo;</p>
                <p class="landing-testimonial-author">Jessica L. <span>Marketing Manager</span></p>
              </div>
              <div class="landing-testimonial-card">
                <p class="landing-testimonial-quote">&ldquo;The &lsquo;Surgical Lens&rsquo; was intense, but it revealed a pattern I&rsquo;d been stuck in for years. It&rsquo;s not always easy, but it&rsquo;s incredibly effective for real insight.&rdquo;</p>
                <p class="landing-testimonial-author">Mike P. <span>Software Engineer</span></p>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing">
          <div class="landing-container">
            <div class="landing-section-header">
              <h2>Simple, Transparent Pricing</h2>
              <p>One price for unlimited insight. Start your journey with a 7-day free trial.</p>
            </div>
            <div class="landing-pricing-grid">
              @for (plan of plans; track plan.title) {
                <div class="landing-pricing-card" [class.popular]="plan.popular">
                  <h3>{{ plan.title }}</h3>
                  <p class="landing-price">{{ plan.price }}<span>{{ plan.period }}</span></p>
                  <p>{{ plan.blurb }}</p>
                  <ul>
                    @for (feature of plan.features; track feature) {
                      <li>
                        <svg viewBox="0 0 20 20" fill="currentColor">
                          <path fill-rule="evenodd" clip-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" />
                        </svg>
                        {{ feature }}
                      </li>
                    }
                  </ul>
                  <button type="button" class="btn" [class]="'btn btn-' + plan.variant" (click)="enterApp()">Choose Plan</button>
                </div>
              }
            </div>
          </div>
        </section>

        <section id="landing-faq">
          <div class="landing-container">
            <div class="landing-section-header"><h2>Frequently Asked Questions</h2></div>
            <div class="landing-faq-container">
              @for (item of faq; track item.question) {
                <details class="landing-faq-item">
                  <summary>{{ item.question }}</summary>
                  <div class="landing-faq-content"><p>{{ item.answer }}</p></div>
                </details>
              }
            </div>
          </div>
        </section>

        <section id="landing-cta">
          <div class="landing-container">
            <h2>Ready to See Yourself Clearly?</h2>
            <p>Begin your first session and discover the power of radical insight. Your first week is on us.</p>
            <button type="button" class="btn btn-secondary" (click)="enterApp()">Begin Session</button>
          </div>
        </section>
      </main>

      <footer class="landing-footer">
        <div class="landing-container">
          <div class="landing-footer-grid">
            <div class="landing-footer-col">
              <span class="landing-footer-wordmark">Therpf.ai</span>
              <p>Radical Insight. On Your Terms.</p>
            </div>
            <div class="landing-footer-col">
              <h5>Product</h5>
              <ul>
                <li><a href="#landing-experience" (click)="scrollTo('landing-experience', $event)">The Experience</a></li>
                <li><a href="#pricing" (click)="scrollTo('pricing', $event)">Pricing</a></li>
                <li><a href="#landing-faq" (click)="scrollTo('landing-faq', $event)">FAQ</a></li>
              </ul>
            </div>
            <div class="landing-footer-col">
              <h5>Company</h5>
              <ul>
                <li><a href="#" (click)="$event.preventDefault()">About Us</a></li>
                <li><a href="#" (click)="$event.preventDefault()">Blog</a></li>
                <li><a href="#" (click)="$event.preventDefault()">Contact</a></li>
              </ul>
            </div>
            <div class="landing-footer-col">
              <h5>Legal</h5>
              <ul>
                <li><a href="#" (click)="$event.preventDefault()">Privacy Policy</a></li>
                <li><a href="#" (click)="$event.preventDefault()">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          <div class="landing-footer-bottom">
            <p>&copy; {{ year }} Therpf.ai. All rights reserved.</p>
          </div>
        </div>
        <app-crisis-disclaimer [onDark]="true" />
      </footer>
    </div>
  `,
})
export class LandingComponent {
  private readonly store = inject(SessionStore);
  readonly year = new Date().getFullYear();

  readonly previewLevel = signal(3);
  readonly level = computed(() => LEVELS[this.previewLevel()]);

  readonly plans: PricingPlan[] = [
    { title: 'Monthly', price: '$14.99', period: '/month', blurb: 'Flexible, cancel anytime.', features: ['Unlimited AI Sessions', 'All 5 Honesty Levels', 'Session History & Insights'], variant: 'secondary' },
    { title: 'Annual', price: '$99', period: '/year', blurb: 'Save over 40%.', features: ['Everything in Monthly', 'Priority Access to New Features', 'Exclusive Content'], variant: 'primary', popular: true },
    { title: 'Lifetime', price: '$299', period: '/one-time', blurb: 'Pay once, own forever.', features: ['Everything in Annual', 'Permanent Access', "Founder's Badge"], variant: 'secondary' },
  ];

  readonly faq = [
    {
      question: 'Is this therapy?',
      answer:
        'No. Therpf is a tool for self-insight, not a replacement for therapy. A therapist guides a session and dictates the pace. With Therpf, you are in complete control. You decide when to be honest with yourself and how deep to go, making it a powerful tool for personal discovery, but distinct from clinical therapy.',
    },
    {
      question: 'How is my privacy protected?',
      answer:
        'We take your privacy extremely seriously. All conversations are encrypted and anonymized. We do not sell your data. You can read our full Privacy Policy for more details.',
    },
    {
      question: 'What techniques is the AI built on?',
      answer:
        'Our AI is built on the principles of evidence-based psychological methods, primarily Cognitive Behavioral Therapy (CBT). It helps you identify, challenge, and reframe negative thought patterns in a structured way to achieve insight.',
    },
  ];

  enterApp(): void {
    this.store.goToScreen(SCREENS.HOME);
  }

  beginSessionAtLevel(level: number): void {
    this.store.setHonestyLevel(level);
    this.store.goToScreen(SCREENS.HONESTY_SELECTION);
  }

  onPreview(e: Event): void {
    this.previewLevel.set(Number((e.target as HTMLInputElement).value));
  }

  scrollTo(id: string, e: Event): void {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }
}
