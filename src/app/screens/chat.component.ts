import { Component, ElementRef, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { BlindSpotUnlockBarComponent } from '../components/blind-spot-unlock-bar.component';
import { LEVELS, roundLevel } from '../constants/levels';
import { ApiService } from '../core/api.service';
import { fileToSmallDataUrl } from '../core/image-util';
import { SessionStore } from '../core/session.store';

// Keeps each turn a real exchange, not a journal dump, and API cost predictable.
// Frontend enforcement only; the backend should reject anything over this too.
const MAX_MESSAGE_LENGTH = 500;
const COUNTER_SHOW_THRESHOLD = MAX_MESSAGE_LENGTH - 100;
const AVATAR_KEY = 'therpf-user-avatar';

@Component({
  selector: 'app-chat',
  imports: [BlindSpotUnlockBarComponent],
  template: `
    <div class="screen chat-screen" [class]="'theme-level-' + whole()">
      <div class="deck-chat-top">
        <div class="deck-avatar-col">
          <div class="deck-avatar"><img src="images/therpf-icon-transparent.png" alt="" /></div>
          <span>THERPF &middot; Level {{ store.honestyLevel() }}</span>
        </div>
        <div class="deck-avatar-col">
          <button type="button" class="deck-avatar deck-avatar--upload" (click)="avatarInput.click()" aria-label="Upload your image">
            @if (userAvatar()) {
              <img [src]="userAvatar()" alt="" class="cover" />
            } @else {
              +
            }
          </button>
          <span>your image / upload</span>
          <input #avatarInput type="file" accept="image/*" hidden (change)="onAvatarPick($event)" />
        </div>
      </div>

      <!-- Current exchange only: older turns fade away. The backend keeps the full history. -->
      <div class="message-list" #messageList>
        @if (hiddenCount() > 0) {
          <div class="message-earlier-fade" aria-hidden="true">Earlier in this conversation&hellip;</div>
        }
        @for (message of visibleMessages(); track message.id) {
          <div class="message" [class]="message.sender">
            <div class="message-content">{{ message.text }}</div>
          </div>
        }
        @if (store.blindSpotUnlocked() && !store.blindSpotRevealed() && !store.isAiResponding()) {
          <div class="blindspot-inline-chip">
            <span class="blindspot-inline-dot" aria-hidden="true"></span>
            POTENTIAL BLIND SPOT DETECTED <span aria-hidden="true">&#9632;</span>
          </div>
        }
        @if (store.isAiResponding()) {
          <div class="message ai typing">
            <div class="message-content">
              <div class="typing-indicator"><span></span><span></span><span></span></div>
            </div>
          </div>
        }
      </div>

      <app-blind-spot-unlock-bar />

      <form class="message-form" (submit)="onSubmit($event)">
        <div class="message-input-wrap">
          <textarea
            #textarea
            rows="1"
            placeholder="Say what's on your mind..."
            [attr.maxlength]="max"
            [value]="draft()"
            [disabled]="store.isAiResponding()"
            (input)="onInput($event)"
            (keydown)="onKeydown($event)"
          ></textarea>
          @if (showCounter()) {
            <span class="message-char-count" [class.limit-warning]="remaining() <= 20">{{ remaining() }}</span>
          }
        </div>
        <button type="submit" [disabled]="store.isAiResponding() || !draft().trim()">&uarr;</button>
      </form>
    </div>
  `,
})
export class ChatComponent implements OnInit {
  readonly store = inject(SessionStore);
  private readonly api = inject(ApiService);

  readonly max = MAX_MESSAGE_LENGTH;
  readonly draft = signal('');
  readonly userAvatar = signal<string | null>(this.readAvatar());

  private readonly messageList = viewChild.required<ElementRef<HTMLElement>>('messageList');
  private readonly textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>('textarea');

  readonly whole = computed(() => roundLevel(this.store.honestyLevel()));
  readonly visibleMessages = computed(() => this.store.messages().slice(-2));
  readonly hiddenCount = computed(() => Math.max(0, this.store.messages().length - this.visibleMessages().length));
  readonly remaining = computed(() => MAX_MESSAGE_LENGTH - this.draft().length);
  readonly showCounter = computed(() => this.draft().length >= COUNTER_SHOW_THRESHOLD);

  constructor() {
    // Keep the newest message in view.
    effect(() => {
      this.store.messages();
      this.store.isAiResponding();
      setTimeout(() => {
        const el = this.messageList().nativeElement;
        el.scrollTop = el.scrollHeight;
      });
    });
  }

  /** Seed the conversation with the level's opening line, once. */
  ngOnInit(): void {
    if (this.store.messages().length === 0) {
      this.store.addAiMessage(LEVELS[this.whole()].initialMessage);
    }
  }

  private readAvatar(): string | null {
    try {
      return localStorage.getItem(AVATAR_KEY);
    } catch {
      return null;
    }
  }

  async onAvatarPick(e: Event): Promise<void> {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const src = await fileToSmallDataUrl(file, 256);
      this.userAvatar.set(src);
      localStorage.setItem(AVATAR_KEY, src);
    } catch {
      /* ignore a bad file */
    }
  }

  onInput(e: Event): void {
    const el = e.target as HTMLTextAreaElement;
    this.draft.set(el.value.slice(0, MAX_MESSAGE_LENGTH));
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void this.onSubmit(e);
    }
  }

  async onSubmit(e: Event): Promise<void> {
    e.preventDefault();
    const text = this.draft().trim().slice(0, MAX_MESSAGE_LENGTH);
    const sessionId = this.store.sessionId();
    if (!text || this.store.isAiResponding() || !sessionId) return;

    this.store.addUserMessage(text);
    this.draft.set('');
    this.textarea().nativeElement.style.height = 'auto';

    try {
      const reply = await this.api.getAiChatResponse({
        sessionId,
        message: text,
        honestyLevel: this.store.honestyLevel(),
      });
      this.store.addAiMessage(reply.text);
      this.store.syncFromChatResponse({ messageCount: reply.messageCount, showBlindSpotButton: reply.showBlindSpotButton });
    } catch (err) {
      this.store.addAiMessage(`Couldn't reach the server — ${(err as Error).message}. Check that the backend is running.`);
      this.store.isAiResponding.set(false);
    }
  }
}
