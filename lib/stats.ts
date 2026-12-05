export const CHARS_PER_WORD = 5;
export const SUSPICIOUS_RAW_WPM = 300;

export interface CharCounts {
  correct: number;
  incorrect: number;
  missed: number;
  extra: number;
}

export interface KeystrokeEvent {
  /** ms since test start */
  t: number;
  kind: "char" | "space";
  correct: boolean;
  /** net (correctly placed) characters right after this keystroke */
  netChars: number;
}

export interface TimelinePoint {
  second: number;
  wpm: number;
  raw: number;
  errors: number;
}

function minutes(ms: number): number {
  return ms / 60000;
}

export function netWpm(correctChars: number, ms: number): number {
  if (ms <= 0 || correctChars <= 0) return 0;
  return correctChars / CHARS_PER_WORD / minutes(ms);
}

export function rawWpm(typedChars: number, ms: number): number {
  if (ms <= 0 || typedChars <= 0) return 0;
  return typedChars / CHARS_PER_WORD / minutes(ms);
}

export function cpm(chars: number, ms: number): number {
  if (ms <= 0 || chars <= 0) return 0;
  return chars / minutes(ms);
}

export function accuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 0;
  return (Math.max(0, correctKeystrokes) / totalKeystrokes) * 100;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function stdDev(values: number[]): number {
  if (values.length === 0) return 0;
  const m = mean(values);
  return Math.sqrt(mean(values.map((v) => (v - m) ** 2)));
}

/** 100 - CV×100, clamped to [0, 100]. */
export function consistency(perSecondWpm: number[]): number {
  const m = mean(perSecondWpm);
  if (perSecondWpm.length === 0 || m <= 0) return 0;
  const cv = stdDev(perSecondWpm) / m;
  return Math.min(100, Math.max(0, 100 - cv * 100));
}

export function round(value: number): number {
  return Number.isFinite(value) ? Math.round(value) : 0;
}

export function buildTimeline(events: KeystrokeEvent[], durationMs: number): TimelinePoint[] {
  const seconds = Math.max(1, Math.ceil(durationMs / 1000 - 1e-9));
  const points: TimelinePoint[] = [];
  let idx = 0;
  let lastNet = 0;
  for (let s = 1; s <= seconds; s++) {
    const end = Math.min(s * 1000, durationMs);
    const start = (s - 1) * 1000;
    let typed = 0;
    let errors = 0;
    while (idx < events.length && (s === seconds || events[idx].t < s * 1000)) {
      const e = events[idx];
      typed++;
      if (!e.correct) errors++;
      lastNet = e.netChars;
      idx++;
    }
    const span = Math.max(end - start, 1);
    points.push({
      second: s,
      wpm: netWpm(lastNet, end),
      raw: rawWpm(typed, span),
      errors,
    });
  }
  return points;
}

/** Detects robot-like, perfectly regular keystroke intervals. */
export function hasInhumanRegularity(events: KeystrokeEvent[]): boolean {
  if (events.length < 30) return false;
  const intervals: number[] = [];
  for (let i = 1; i < events.length; i++) intervals.push(events[i].t - events[i - 1].t);
  const m = mean(intervals);
  if (m <= 0) return true;
  return stdDev(intervals) / m < 0.08;
}

export function isSuspicious(raw: number, acc: number, events: KeystrokeEvent[]): boolean {
  if (raw > SUSPICIOUS_RAW_WPM) return true;
  return acc >= 100 && hasInhumanRegularity(events);
}

export interface ResultInput {
  durationMs: number;
  netChars: number;
  typedChars: number;
  correctKeystrokes: number;
  totalKeystrokes: number;
  chars: CharCounts;
  events: KeystrokeEvent[];
}

export interface ComputedResult {
  wpm: number;
  raw: number;
  accuracy: number;
  consistency: number;
  cpm: number;
  durationMs: number;
  chars: CharCounts;
  timeline: TimelinePoint[];
  suspicious: boolean;
}

export function computeResult(input: ResultInput): ComputedResult {
  const timeline = buildTimeline(input.events, input.durationMs);
  const rawValue = rawWpm(input.typedChars, input.durationMs);
  const accValue = accuracy(input.correctKeystrokes, input.totalKeystrokes);
  return {
    wpm: round(netWpm(input.netChars, input.durationMs)),
    raw: round(rawValue),
    accuracy: round(accValue),
    consistency: round(consistency(timeline.map((p) => p.raw))),
    cpm: round(cpm(input.netChars, input.durationMs)),
    durationMs: input.durationMs,
    chars: input.chars,
    timeline,
    suspicious: isSuspicious(rawValue, accValue, input.events),
  };
}

export function levelLabel(wpm: number): string {
  if (wpm < 20) return "Başlangıç";
  if (wpm < 40) return "Orta";
  if (wpm < 60) return "İyi";
  if (wpm < 80) return "Çok iyi";
  if (wpm < 100) return "Uzman";
  return "Efsane";
}
