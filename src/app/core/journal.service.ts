import { Injectable, signal } from '@angular/core';
import { Checkin, exportAllData, getAllCheckins, putCheckin } from './local-store';

const pad = (n: number) => String(n).padStart(2, '0');
const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => dateKey(new Date());

/** Consecutive-day streak counted backward from today (today may be missing). */
function computeStreak(checkins: Checkin[]): number {
  if (checkins.length === 0) return 0;
  const dates = new Set(checkins.map((c) => c.date));
  const cursor = new Date();
  if (!dates.has(todayKey())) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (dates.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** On-device check-ins and streak (IndexedDB). Fails soft if storage is unavailable. */
@Injectable({ providedIn: 'root' })
export class JournalService {
  readonly checkins = signal<Checkin[]>([]);
  readonly isLoaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly streak = signal(0);

  async loadCheckins(): Promise<void> {
    try {
      const checkins = await getAllCheckins();
      this.checkins.set(checkins);
      this.streak.set(computeStreak(checkins));
      this.loadError.set(null);
    } catch (e) {
      this.loadError.set((e as Error).message);
    }
    this.isLoaded.set(true);
  }

  async recordCheckin(p: { mood: string; note?: string; honestyLevel?: number | null }): Promise<void> {
    const record: Checkin = {
      date: todayKey(),
      mood: p.mood,
      note: p.note ?? '',
      honestyLevel: p.honestyLevel ?? null,
      createdAt: Date.now(),
    };
    try {
      await putCheckin(record);
      const checkins = await getAllCheckins();
      this.checkins.set(checkins);
      this.streak.set(computeStreak(checkins));
    } catch (e) {
      this.loadError.set((e as Error).message);
    }
  }

  hasCheckedInToday(): boolean {
    return this.checkins().some((c) => c.date === todayKey());
  }

  async exportJournal() {
    try {
      return await exportAllData();
    } catch (e) {
      this.loadError.set((e as Error).message);
      return null;
    }
  }
}
