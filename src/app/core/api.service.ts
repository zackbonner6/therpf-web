import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { TherpfUser } from './auth.service';

/**
 * The single place that talks to Bryson's FastAPI backend. Screens only call
 * the methods here; nothing else touches HTTP or URLs.
 */
export interface ChatReply {
  text: string;
  showBlindSpotButton: boolean;
  messageCount: number;
}

export interface BlindSpotInsight {
  title: string;
  insight: string;
}

export interface SessionSummary {
  keyThemes: string;
  blindSpot: string;
  nextSteps: string | null;
  userExcerpts?: string[];
  isRealSummary: boolean;
}

interface ChatResponseDto {
  reply: string;
  show_blindspot_button?: boolean;
  message_count: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    try {
      return await firstValueFrom(this.http.request<T>(method, `${this.base}${path}`, { body }));
    } catch (e) {
      if (e instanceof HttpErrorResponse) {
        if (e.status === 0) {
          throw new Error(`Could not reach the backend at ${this.base}. Is it running?`);
        }
        const detail = e.error?.message ?? e.error?.detail ?? e.statusText;
        throw new Error(`Backend error (${e.status}): ${detail}`);
      }
      throw e;
    }
  }

  /** POST /chat. The backend keeps history server-side, keyed by sessionId. */
  async getAiChatResponse(p: { sessionId: string; message: string; honestyLevel: number }): Promise<ChatReply> {
    const data = await this.call<ChatResponseDto>('POST', '/chat', {
      session_id: p.sessionId,
      user_message: p.message,
      honesty_level: p.honestyLevel,
    });
    return {
      text: data.reply,
      showBlindSpotButton: Boolean(data.show_blindspot_button),
      messageCount: data.message_count,
    };
  }

  /** POST /blindspot/{id}. 400 means there is nothing verified to reveal yet. */
  async getBlindSpotInsight(sessionId: string): Promise<BlindSpotInsight> {
    const data = await this.call<{ blindspot_insight: string }>('POST', `/blindspot/${sessionId}`);
    return { title: 'Your Blind Spot', insight: data.blindspot_insight };
  }

  /** POST /auth/google: exchange a Google ID token for a Therpf bearer token. */
  async signInWithGoogle(idToken: string): Promise<{ token: string; user: TherpfUser }> {
    const data = await this.call<{ access_token: string; user: TherpfUser }>('POST', '/auth/google', {
      id_token: idToken,
    });
    return { token: data.access_token, user: data.user };
  }

  /**
   * Tries the real endpoint (POST /summary/{id}, expected { key_themes,
   * next_steps }) and falls back to a summary built from what is genuinely
   * known on the client until Bryson ships it. Nothing is invented.
   */
  async getSessionSummary(p: {
    sessionId: string | null;
    honestyLevel: number;
    userMessages: string[];
    blindSpot: BlindSpotInsight | null;
  }): Promise<SessionSummary> {
    const blindSpot = p.blindSpot?.insight || 'You didn’t reveal a Blind Spot this session.';
    if (p.sessionId) {
      try {
        const data = await this.call<{ key_themes: string; next_steps?: string }>(
          'POST',
          `/summary/${p.sessionId}`,
        );
        return { keyThemes: data.key_themes, blindSpot, nextSteps: data.next_steps ?? null, isRealSummary: true };
      } catch {
        /* endpoint missing or backend down: use the local summary */
      }
    }
    const n = p.userMessages.length;
    return {
      userExcerpts: p.userMessages.slice(-3),
      keyThemes: `${n} message${n === 1 ? '' : 's'} at Honesty Level ${p.honestyLevel}.`,
      blindSpot,
      nextSteps: null,
      isRealSummary: false,
    };
  }
}
