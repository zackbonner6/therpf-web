import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BlindSpotInsight, SessionSummary } from './api.service';
import { SCREENS } from '../constants/screens';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  createdAt: number;
}

let messageIdCounter = 0;
const nextMessageId = () => `msg-${Date.now()}-${messageIdCounter++}`;
const generateSessionId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Conversation state (the signals equivalent of the old Zustand store).
 * Navigation is real routes now; goToScreen just navigates.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly router = inject(Router);

  /** Minted when "Start Conversation" is pressed; sent with every /chat call. */
  readonly sessionId = signal<string | null>(null);
  readonly honestyLevel = signal(3);
  /** Local UI copy only; the backend keeps the real history. */
  readonly messages = signal<ChatMessage[]>([]);
  /** Mirrors the backend's message_count from the last /chat response. */
  readonly exchangeCount = signal(0);
  readonly isAiResponding = signal(false);
  /** Authoritative: set from the backend's show_blindspot_button flag. */
  readonly blindSpotUnlocked = signal(false);
  readonly blindSpotRevealed = signal(false);
  readonly blindSpotContent = signal<BlindSpotInsight | null>(null);
  readonly summaryContent = signal<SessionSummary | null>(null);

  readonly hasActiveSession = computed(() => this.sessionId() !== null);

  goToScreen(path: string): void {
    this.router.navigateByUrl(path);
  }

  setHonestyLevel(level: number): void {
    this.honestyLevel.set(level);
  }

  beginSession(): void {
    // Keep an existing sessionId (user went back to Honesty and forward again).
    if (!this.sessionId()) this.sessionId.set(generateSessionId());
    this.goToScreen(SCREENS.CHAT);
  }

  addUserMessage(text: string): void {
    this.messages.update((m) => [...m, { id: nextMessageId(), sender: 'user', text, createdAt: Date.now() }]);
    this.isAiResponding.set(true);
  }

  addAiMessage(text: string): void {
    this.messages.update((m) => [...m, { id: nextMessageId(), sender: 'ai', text, createdAt: Date.now() }]);
    this.isAiResponding.set(false);
  }

  syncFromChatResponse(p: { messageCount: number; showBlindSpotButton: boolean }): void {
    this.exchangeCount.set(p.messageCount);
    this.blindSpotUnlocked.set(p.showBlindSpotButton);
  }

  revealBlindSpot(): boolean {
    if (!this.blindSpotUnlocked()) return false;
    this.blindSpotRevealed.set(true);
    this.goToScreen(SCREENS.BLIND_SPOT);
    return true;
  }

  /** Backend refused the reveal: lock the button so it can't hit the same dead end. */
  markBlindSpotUnavailable(): void {
    this.blindSpotRevealed.set(false);
    this.blindSpotUnlocked.set(false);
  }

  resetSession(): void {
    this.sessionId.set(null);
    this.honestyLevel.set(3);
    this.messages.set([]);
    this.exchangeCount.set(0);
    this.isAiResponding.set(false);
    this.blindSpotUnlocked.set(false);
    this.blindSpotRevealed.set(false);
    this.blindSpotContent.set(null);
    this.summaryContent.set(null);
  }
}
