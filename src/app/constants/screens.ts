/** Route paths for every screen. `SessionStore.goToScreen(SCREENS.X)` navigates to them. */
export const SCREENS = {
  WELCOME: '/',
  SIGN_IN: '/sign-in',
  HOME: '/home',
  HONESTY_SELECTION: '/honesty',
  TRANSITION: '/transition',
  CHAT: '/chat',
  BLIND_SPOT: '/blind-spot',
  SUMMARY: '/summary',
  JOURNAL: '/journal',
  LIFE_PLANNER: '/life-planner',
  PATTERNS: '/patterns',
} as const;

export type ScreenPath = (typeof SCREENS)[keyof typeof SCREENS];
