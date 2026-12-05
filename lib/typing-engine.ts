import { computeResult, type CharCounts, type ComputedResult, type KeystrokeEvent } from "./stats";
import { nfc, splitChars } from "./turkish";

export type FinishRule = { type: "time"; ms: number } | { type: "words" };

export const MAX_EXTRA_CHARS = 20;

export interface EngineState {
  words: string[];
  inputs: string[];
  current: number;
  status: "idle" | "running" | "finished";
  rule: FinishRule;
  startTime: number | null;
  endTime: number | null;
  totalKeystrokes: number;
  correctKeystrokes: number;
  events: KeystrokeEvent[];
  /** expected character -> number of wrong keystrokes */
  errorsByChar: Record<string, number>;
  /** word -> number of errors made inside it */
  errorsByWord: Record<string, number>;
}

export type EngineAction =
  | { type: "input"; char: string; now: number }
  | { type: "backspace"; now: number }
  | { type: "deleteWord"; now: number }
  | { type: "tick"; now: number }
  | { type: "appendWords"; words: string[] }
  | { type: "reset"; words: string[]; rule: FinishRule };

export function createEngine(words: string[], rule: FinishRule): EngineState {
  return {
    words: words.map(nfc),
    inputs: [""],
    current: 0,
    status: "idle",
    rule,
    startTime: null,
    endTime: null,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    events: [],
    errorsByChar: {},
    errorsByWord: {},
  };
}

function bump(map: Record<string, number>, key: string): Record<string, number> {
  return { ...map, [key]: (map[key] ?? 0) + 1 };
}

/** Correctly placed characters: correct committed words (+1 space each) plus a correct prefix of the active word. */
export function countNetChars(words: string[], inputs: string[], current: number): number {
  let total = 0;
  for (let i = 0; i < current; i++) {
    if (inputs[i] === words[i]) total += splitChars(words[i]).length + 1;
  }
  const active = inputs[current] ?? "";
  const target = words[current] ?? "";
  if (active && target.startsWith(active)) total += splitChars(active).length;
  return total;
}

/** All typed characters in final state, including spaces between committed words. */
export function countTypedChars(inputs: string[], current: number): number {
  let total = 0;
  for (let i = 0; i <= current && i < inputs.length; i++) {
    total += splitChars(inputs[i] ?? "").length;
    if (i < current) total += 1;
  }
  return total;
}

export function countChars(words: string[], inputs: string[], current: number, lastCommitted: boolean): CharCounts {
  const counts: CharCounts = { correct: 0, incorrect: 0, missed: 0, extra: 0 };
  for (let i = 0; i <= current && i < words.length; i++) {
    const target = splitChars(words[i]);
    const typed = splitChars(inputs[i] ?? "");
    const committed = i < current || lastCommitted;
    for (let j = 0; j < Math.max(target.length, typed.length); j++) {
      if (j >= target.length) counts.extra++;
      else if (j >= typed.length) {
        if (committed) counts.missed++;
      } else if (typed[j] === target[j]) counts.correct++;
      else counts.incorrect++;
    }
    if (i < current && typed.length > 0 && inputs[i] === words[i]) counts.correct++; // space
  }
  return counts;
}

export function elapsedMs(state: EngineState, now: number): number {
  if (state.startTime === null) return 0;
  const end = state.endTime ?? now;
  const elapsed = Math.max(0, end - state.startTime);
  return state.rule.type === "time" ? Math.min(elapsed, state.rule.ms) : elapsed;
}

function finish(state: EngineState, now: number): EngineState {
  const end =
    state.rule.type === "time" && state.startTime !== null ? Math.min(now, state.startTime + state.rule.ms) : now;
  return { ...state, status: "finished", endTime: end };
}

function withEvent(state: EngineState, now: number, kind: KeystrokeEvent["kind"], correct: boolean): EngineState {
  const start = state.startTime ?? now;
  const event: KeystrokeEvent = {
    t: now - start,
    kind,
    correct,
    netChars: countNetChars(state.words, state.inputs, state.current),
  };
  return {
    ...state,
    totalKeystrokes: state.totalKeystrokes + 1,
    correctKeystrokes: state.correctKeystrokes + (correct ? 1 : 0),
    events: [...state.events, event],
  };
}

function timeIsUp(state: EngineState, now: number): boolean {
  return state.rule.type === "time" && state.startTime !== null && now - state.startTime >= state.rule.ms;
}

function handleSpace(state: EngineState, now: number): EngineState {
  const input = state.inputs[state.current] ?? "";
  if (!input) return state;
  const target = state.words[state.current] ?? "";
  const correct = input === target;
  let next: EngineState = { ...state };
  if (!correct) {
    const typedLen = splitChars(input).length;
    const targetChars = splitChars(target);
    if (typedLen < targetChars.length) {
      next.errorsByWord = bump(next.errorsByWord, target);
      for (const ch of targetChars.slice(typedLen)) next.errorsByChar = bump(next.errorsByChar, ch);
    }
  }
  const inputs = [...state.inputs];
  inputs[state.current + 1] = inputs[state.current + 1] ?? "";
  next = { ...next, inputs, current: state.current + 1 };
  next = withEvent(next, now, "space", correct);
  if (state.rule.type === "words" && state.current >= state.words.length - 1) {
    return finish({ ...next, current: state.current, inputs: state.inputs }, now);
  }
  return next;
}

function handleChar(state: EngineState, rawChar: string, now: number): EngineState {
  const char = nfc(rawChar);
  const target = splitChars(state.words[state.current] ?? "");
  const input = state.inputs[state.current] ?? "";
  const pos = splitChars(input).length;
  if (pos >= target.length + MAX_EXTRA_CHARS) return state;
  const expected = target[pos];
  const correct = expected !== undefined && expected === char;
  const inputs = [...state.inputs];
  inputs[state.current] = input + char;
  let next: EngineState = { ...state, inputs };
  if (!correct) {
    next.errorsByWord = bump(next.errorsByWord, state.words[state.current] ?? "");
    if (expected !== undefined) next.errorsByChar = bump(next.errorsByChar, expected);
  }
  next = withEvent(next, now, "char", correct);
  const isLast = state.current >= state.words.length - 1;
  if (state.rule.type === "words" && isLast && inputs[state.current] === state.words[state.current]) {
    return finish(next, now);
  }
  return next;
}

export function engineReducer(state: EngineState, action: EngineAction): EngineState {
  switch (action.type) {
    case "reset":
      return createEngine(action.words, action.rule);
    case "appendWords":
      return { ...state, words: [...state.words, ...action.words.map(nfc)] };
    case "tick":
      if (state.status === "running" && timeIsUp(state, action.now)) return finish(state, action.now);
      return state;
    case "input": {
      if (state.status === "finished") return state;
      if (timeIsUp(state, action.now)) return finish(state, action.now);
      if (!action.char) return state;
      let next = state;
      if (state.status === "idle") {
        if (action.char === " ") return state;
        next = { ...state, status: "running", startTime: action.now };
      }
      return action.char === " " ? handleSpace(next, action.now) : handleChar(next, action.char, action.now);
    }
    case "backspace": {
      if (state.status !== "running") return state;
      const input = state.inputs[state.current] ?? "";
      if (input) {
        const inputs = [...state.inputs];
        inputs[state.current] = splitChars(input).slice(0, -1).join("");
        return { ...state, inputs };
      }
      return goBack(state);
    }
    case "deleteWord": {
      if (state.status !== "running") return state;
      const input = state.inputs[state.current] ?? "";
      if (input) {
        const inputs = [...state.inputs];
        inputs[state.current] = "";
        return { ...state, inputs };
      }
      const back = goBack(state);
      if (back === state) return state;
      const inputs = [...back.inputs];
      inputs[back.current] = "";
      return { ...back, inputs };
    }
    default:
      return state;
  }
}

function goBack(state: EngineState): EngineState {
  const prev = state.current - 1;
  if (prev < 0) return state;
  if (state.inputs[prev] === state.words[prev]) return state;
  return { ...state, current: prev, inputs: state.inputs.slice(0, prev + 1) };
}

export function engineResult(state: EngineState, now: number): ComputedResult {
  const durationMs = elapsedMs(state, now);
  return computeResult({
    durationMs,
    netChars: countNetChars(state.words, state.inputs, state.current),
    typedChars: countTypedChars(state.inputs, state.current),
    correctKeystrokes: state.correctKeystrokes,
    totalKeystrokes: state.totalKeystrokes,
    chars: countChars(state.words, state.inputs, state.current, state.status === "finished" && state.rule.type === "words"),
    events: state.events,
  });
}

export function hardestWords(errorsByWord: Record<string, number>, limit = 5): { word: string; errors: number }[] {
  return Object.entries(errorsByWord)
    .filter(([w]) => w)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr"))
    .slice(0, limit)
    .map(([word, errors]) => ({ word, errors }));
}
