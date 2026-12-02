import { Injectable, signal } from '@angular/core';

/**
 * Personalization = Mode (Light / Dusk / Dark) + Accent color.
 * Mode sets the base palette via `data-theme` on <html> (see styles/theme.css).
 * The accent is any color the user picks; it is auto-adjusted for the current
 * mode so text and buttons stay readable (WCAG AA 4.5:1) whatever they choose.
 * Both persist on this device (localStorage).
 */
export type Mode = 'light' | 'dusk' | 'dark';

export const THEMES: { id: Mode; label: string; swatch: string }[] = [
  { id: 'light', label: 'Light', swatch: '#f6f5f2' },
  { id: 'dusk', label: 'Dusk', swatch: '#4a5163' },
  { id: 'dark', label: 'Dark', swatch: '#0b0d12' },
];

export const ACCENTS: { id: string; label: string; color: string }[] = [
  { id: 'indigo', label: 'Indigo', color: '#7c6bd6' },
  { id: 'ocean', label: 'Ocean', color: '#3d8bd9' },
  { id: 'teal', label: 'Teal', color: '#2fa699' },
  { id: 'sage', label: 'Sage', color: '#6aa77f' },
  { id: 'brass', label: 'Brass', color: '#c99a4b' },
  { id: 'coral', label: 'Coral', color: '#e0735f' },
  { id: 'rose', label: 'Rose', color: '#d4608f' },
  { id: 'violet', label: 'Violet', color: '#a15cd6' },
];

const MODE_IDS = THEMES.map((t) => t.id);
const DEFAULT_MODE: Mode = 'dark';
const THEME_KEY = 'therpf-theme-v2';
const ACCENT_KEY = 'therpf-accent';
/** Surface the accent must read against, per mode (matches --bg-white). */
const SURFACE: Record<Mode, string> = { light: '#ffffff', dusk: '#353b49', dark: '#12151c' };
const ACCENT_VARS = ['--primary-color', '--primary-light', '--accent-glow', '--bubble-ai-bg', '--bubble-ai-border', '--disclaimer-link'];

/* ---------- color math ---------- */
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) as [number, number, number];
}
function rgbToHex([r, g, b]: number[]): string {
  return `#${[r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
}
function rgbToHsl([r0, g0, b0]: number[]): [number, number, number] {
  const r = r0 / 255, g = g0 / 255, b = b0 / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hslToRgb([h, s, l]: number[]): number[] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
function luminance(hex: string): number {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = hexToRgb(hex).map(f);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
}

/** Nudge lightness (keeping hue) until the color reads at 4.5:1+ on the surface. */
function tuneAccent(hex: string, mode: Mode): string {
  const surface = SURFACE[mode];
  const dir = mode === 'light' ? -1 : 1;
  const [h, s0, l0] = rgbToHsl(hexToRgb(hex));
  const s = Math.min(s0, 0.75);
  let l = l0;
  let out = rgbToHex(hslToRgb([h, s, l]));
  for (let i = 0; i < 60 && contrast(out, surface) < 4.5; i++) {
    l = clamp(l + dir * 0.02, 0, 1);
    out = rgbToHex(hslToRgb([h, s, l]));
  }
  return out;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* best-effort persistence only */
  }
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<Mode>(DEFAULT_MODE);
  /** null = the mode's own default accent */
  readonly accent = signal<string | null>(null);

  constructor() {
    const storedMode = read(THEME_KEY) as Mode | null;
    const storedAccent = read(ACCENT_KEY);
    this.mode.set(storedMode && MODE_IDS.includes(storedMode) ? storedMode : DEFAULT_MODE);
    this.accent.set(/^#[0-9a-f]{6}$/i.test(storedAccent ?? '') ? storedAccent : null);
    this.apply();
  }

  setMode(mode: Mode): void {
    if (!MODE_IDS.includes(mode)) return;
    this.mode.set(mode);
    write(THEME_KEY, mode);
    this.apply();
  }

  setAccent(accent: string): void {
    this.accent.set(accent);
    write(ACCENT_KEY, accent);
    this.apply();
  }

  resetAccent(): void {
    this.accent.set(null);
    write(ACCENT_KEY, null);
    this.apply();
  }

  private apply(): void {
    const root = document.documentElement;
    const mode = this.mode();
    const accent = this.accent();
    root.setAttribute('data-theme', mode);
    if (!accent) {
      ACCENT_VARS.forEach((v) => root.style.removeProperty(v));
      return;
    }
    const tuned = tuneAccent(accent, mode);
    const [r, g, b] = hexToRgb(tuned);
    const surface = SURFACE[mode];
    root.style.setProperty('--primary-color', tuned);
    root.style.setProperty('--primary-light', `rgba(${r}, ${g}, ${b}, ${mode === 'light' ? 0.14 : 0.18})`);
    root.style.setProperty('--accent-glow', `rgba(${r}, ${g}, ${b}, ${mode === 'dark' ? 0.2 : 0.24})`);
    root.style.setProperty('--bubble-ai-bg', mix(surface, tuned, mode === 'light' ? 0.16 : 0.3));
    root.style.setProperty('--bubble-ai-border', `rgba(${r}, ${g}, ${b}, 0.45)`);
    root.style.setProperty('--disclaimer-link', tuned);
  }
}
