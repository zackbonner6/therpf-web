// Manual session notes (takeaway, next step, mood), saved on this device only.
export interface SessionNotes {
  takeaway: string;
  nextStep: string;
  mood: string | null;
  updatedAt?: number;
}

const KEY = 'therpf-session-notes';

function readAll(): Record<string, SessionNotes> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function loadNotes(sessionId: string | null): SessionNotes {
  return (sessionId && readAll()[sessionId]) || { takeaway: '', nextStep: '', mood: null };
}

export function saveNotes(sessionId: string | null, notes: SessionNotes): void {
  if (!sessionId) return;
  const all = readAll();
  all[sessionId] = { ...notes, updatedAt: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage full */
  }
}

/** Most recently saved note that has any text, for the Journal's Reflection widget. */
export function latestNote(): SessionNotes | null {
  const entries = Object.values(readAll()).filter((n) => n.takeaway || n.nextStep);
  entries.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  return entries[0] ?? null;
}
