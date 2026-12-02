/**
 * ROADMAP FEATURE, NOT PART OF THE CURRENT MVP. Every function returns mock
 * data today and is where a real integration gets wired in later.
 *
 * Integration notes (verified mid-2026): Whoop and Fitbit have real cloud
 * APIs. Apple HealthKit and Android Health Connect are on-device only, so
 * they need a native app or an aggregator (Terra, Spike, Validic). Google Fit
 * is shut down by end of 2026. MyFitnessPal has no open public API. Calendar
 * and email need Google/Microsoft OAuth done on the backend. Schoolwork is
 * Canvas or Google Classroom depending on the school.
 */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface SleepSummary { hoursSlept: number; quality: 'poor' | 'fair' | 'good'; bedtime: string; wakeTime: string }
export interface StepsSummary { steps: number; goal: number }
export interface CalorieSummary { caloriesConsumed: number; goal: number }
export interface JournalEntry { id: string; date: string; honestyLevel: number; excerpt: string; mood: string }
export interface CalendarEvent { id: string; title: string; time: string }
export interface EmailSummary { unreadCount: number; flaggedCount: number }
export interface SchoolTask { id: string; title: string; dueDate: string }
export interface DailyLog { date: string; mood: 'good' | 'rough' | 'neutral'; sleepHours: number; steps: number; workedOut: boolean; note: string }

export async function getSleepSummary(): Promise<SleepSummary> {
  await wait(300);
  return { hoursSlept: 6.8, quality: 'fair', bedtime: '11:42 PM', wakeTime: '6:35 AM' };
}
export async function getStepsSummary(): Promise<StepsSummary> {
  await wait(300);
  return { steps: 6420, goal: 10000 };
}
export async function getCalorieSummary(): Promise<CalorieSummary> {
  await wait(300);
  return { caloriesConsumed: 1450, goal: 2100 };
}
export async function getJournalEntries(): Promise<JournalEntry[]> {
  await wait(300);
  return [
    { id: 'journal-1', date: 'Jul 12, 2026', honestyLevel: 3, excerpt: 'I feel like I keep sabotaging good relationships when things start going well.', mood: 'Reflective' },
    { id: 'journal-2', date: 'Jul 9, 2026', honestyLevel: 4, excerpt: "Realized I've been avoiding the actual conversation and calling it 'being busy.'", mood: 'Uneasy' },
    { id: 'journal-3', date: 'Jul 5, 2026', honestyLevel: 2, excerpt: 'Had a good day. Wanted to note what actually helped this time.', mood: 'Steady' },
  ];
}
export async function getUpcomingEvents(): Promise<CalendarEvent[]> {
  await wait(300);
  return [
    { id: 'evt-1', title: 'Therapist check-in', time: 'Today · 4:00 PM' },
    { id: 'evt-2', title: 'Study group', time: 'Tomorrow · 10:00 AM' },
  ];
}
export async function getEmailSummary(): Promise<EmailSummary> {
  await wait(300);
  return { unreadCount: 12, flaggedCount: 2 };
}
export async function getSchoolTasks(): Promise<SchoolTask[]> {
  await wait(300);
  return [
    { id: 'task-1', title: 'Reading response — Ch. 4', dueDate: 'Due tomorrow' },
    { id: 'task-2', title: 'Group project outline', dueDate: 'Due Fri' },
  ];
}
/** Opt-in only; never pushed into the chat/AI context. */
export async function getDailyLogs(): Promise<DailyLog[]> {
  await wait(300);
  return [
    { date: 'Jul 8', mood: 'good', sleepHours: 7.5, steps: 9200, workedOut: true, note: 'Focused, calm, got things done.' },
    { date: 'Jul 9', mood: 'rough', sleepHours: 5.2, steps: 2100, workedOut: false, note: 'Snapped at a friend, felt foggy all day.' },
    { date: 'Jul 10', mood: 'neutral', sleepHours: 6.5, steps: 5400, workedOut: false, note: 'Fine. Nothing notable.' },
    { date: 'Jul 11', mood: 'good', sleepHours: 7.8, steps: 8700, workedOut: true, note: 'Good workout, clear head.' },
    { date: 'Jul 12', mood: 'rough', sleepHours: 4.9, steps: 1800, workedOut: false, note: 'Rough night, skipped meals then binged.' },
    { date: 'Jul 13', mood: 'good', sleepHours: 7.2, steps: 7600, workedOut: true, note: 'Solid day, stuck to routine.' },
    { date: 'Jul 14', mood: 'rough', sleepHours: 5.5, steps: 2600, workedOut: false, note: 'Anxious, avoided people.' },
  ];
}
