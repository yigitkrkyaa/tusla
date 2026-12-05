"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { addResult, isPersonalBest, loadHistory, saveHistory, type Settings, type TestResult } from "@/lib/storage";
import { generateSentences, generateWords, type TextOptions } from "@/lib/text-generator";
import { createEngine, elapsedMs, engineReducer, engineResult, type FinishRule } from "@/lib/typing-engine";
import type { FinishedTest, TestMeta } from "@/lib/result-types";
import { playClick } from "@/lib/sound";
import { FocusOverlay } from "./FocusOverlay";
import { ModeSelector } from "./ModeSelector";
import { ResultScreen } from "./ResultScreen";
import { useSettings } from "./SettingsProvider";
import { Timer } from "./Timer";
import { TypingArea, type TypingAreaHandle } from "./TypingArea";

const TIME_MODE_BATCH = 60;
const SENTENCE_MIN_WORDS = 30;

function textOptions(s: Settings): TextOptions {
  return { language: s.language, difficulty: s.difficulty, punctuation: s.punctuation, numbers: s.numbers };
}

function ruleFor(s: Settings): FinishRule {
  return s.mode === "time" ? { type: "time", ms: s.time * 1000 } : { type: "words" };
}

function metaFor(s: Settings): TestMeta {
  return {
    mode: s.mode,
    modeValue: s.mode === "time" ? s.time : s.mode === "words" ? s.words : 0,
    language: s.language,
    difficulty: s.difficulty,
    punctuation: s.punctuation,
    numbers: s.numbers,
  };
}

function makeWords(s: Settings): string[] {
  const opts = textOptions(s);
  if (s.mode === "time") return generateWords(TIME_MODE_BATCH * 2, opts);
  if (s.mode === "words") return generateWords(s.words, opts);
  return generateSentences(SENTENCE_MIN_WORDS, opts);
}

export function TypingTest() {
  const { settings, loaded, update } = useSettings();
  const [state, dispatch] = useReducer(engineReducer, undefined, () => createEngine([], { type: "words" }));
  const [finished, setFinished] = useState<FinishedTest | null>(null);
  const [focused, setFocused] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [typingRecently, setTypingRecently] = useState(false);
  const [, setFrame] = useState(0);
  const areaRef = useRef<TypingAreaHandle>(null);
  const metaRef = useRef<TestMeta>(metaFor(settings));
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tabArmed = useRef(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const start = useCallback((words: string[]) => {
    const s = settingsRef.current;
    metaRef.current = metaFor(s);
    dispatch({ type: "reset", words, rule: ruleFor(s) });
    setFinished(null);
    requestAnimationFrame(() => areaRef.current?.focus());
  }, []);

  const newTest = useCallback(() => start(makeWords(settingsRef.current)), [start]);
  const retry = useCallback(() => {
    const words = finished?.words ?? state.words;
    start(words);
  }, [finished, state.words, start]);

  // (Re)generate when the relevant settings change.
  useEffect(() => {
    if (!loaded) return;
    newTest();
  }, [
    loaded,
    newTest,
    settings.mode,
    settings.time,
    settings.words,
    settings.language,
    settings.difficulty,
    settings.punctuation,
    settings.numbers,
  ]);

  // Timer: derive everything from performance.now() so background tabs don't drift.
  useEffect(() => {
    if (state.status !== "running") return;
    const id = setInterval(() => {
      dispatch({ type: "tick", now: performance.now() });
      setFrame((f) => f + 1);
    }, 100);
    const onVisible = () => dispatch({ type: "tick", now: performance.now() });
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [state.status]);

  // Time mode: keep adding words so the text never runs out.
  const { current, words, status } = state;
  const ruleType = state.rule.type;
  useEffect(() => {
    if (ruleType !== "time" || status === "finished" || words.length === 0) return;
    if (words.length - current < TIME_MODE_BATCH) {
      const s = settingsRef.current;
      dispatch({ type: "appendWords", words: generateWords(TIME_MODE_BATCH, textOptions(s), Math.random, words.at(-1)) });
    }
  }, [current, words, ruleType, status]);

  // Finish: compute, persist, show results.
  useEffect(() => {
    if (state.status !== "finished" || finished) return;
    const result = engineResult(state, performance.now());
    const meta = metaRef.current;
    const date = new Date().toISOString();
    const record: TestResult = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      date,
      ...meta,
      wpm: result.wpm,
      raw: result.raw,
      accuracy: result.accuracy,
      consistency: result.consistency,
      cpm: result.cpm,
      durationMs: Math.round(result.durationMs),
      chars: result.chars,
      suspicious: result.suspicious,
      errorsByChar: state.errorsByChar,
    };
    const history = loadHistory();
    const pb = isPersonalBest(history, record);
    saveHistory(addResult(history, record));
    setFinished({
      result,
      meta,
      errorsByChar: state.errorsByChar,
      errorsByWord: state.errorsByWord,
      words: state.words,
      isPersonalBest: pb,
      date,
    });
  }, [state, finished]);

  // Fade the chrome while typing.
  useEffect(() => {
    document.body.dataset.typing = state.status === "running" && focused ? "true" : "false";
    return () => {
      document.body.dataset.typing = "false";
    };
  }, [state.status, focused]);

  // Global shortcuts: Tab + Enter = new test, Esc = restart.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Tab") {
        const inTest = document.activeElement?.getAttribute("aria-label")?.startsWith("Yazma alanı") || state.status !== "idle" || finished;
        if (inTest) e.preventDefault();
        tabArmed.current = true;
        setTimeout(() => (tabArmed.current = false), 1500);
        return;
      }
      if (e.key === "Enter" && tabArmed.current) {
        e.preventDefault();
        tabArmed.current = false;
        newTest();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        retry();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newTest, retry, state.status, finished]);

  useEffect(() => {
    const onBlur = () => setFocused(false);
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  const markTyping = () => {
    setTypingRecently(true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTypingRecently(false), 600);
    if (settingsRef.current.sound) playClick();
  };

  const onChar = useCallback((char: string) => {
    markTyping();
    dispatch({ type: "input", char, now: performance.now() });
  }, []);
  const onBackspace = useCallback(() => {
    markTyping();
    dispatch({ type: "backspace", now: performance.now() });
  }, []);
  const onDeleteWord = useCallback(() => {
    markTyping();
    dispatch({ type: "deleteWord", now: performance.now() });
  }, []);

  const now = typeof performance !== "undefined" ? performance.now() : 0;
  let timerLabel = "";
  if (state.rule.type === "time") {
    const remaining = Math.max(0, state.rule.ms - elapsedMs(state, now));
    timerLabel = String(Math.ceil(remaining / 1000));
  } else {
    timerLabel = `${Math.min(state.current, state.words.length)}/${state.words.length}`;
  }

  if (finished) {
    return (
      <div className="mt-6">
        <ResultScreen test={finished} onRetry={retry} onNew={newTest} />
        <ShortcutHints />
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-col items-center gap-6">
      <ModeSelector
        settings={settings}
        onChange={(patch) => {
          update(patch);
          requestAnimationFrame(() => areaRef.current?.focus());
        }}
      />
      <div className="flex w-full items-center justify-between">
        <Timer label={timerLabel} visible={state.status === "running" || state.rule.type !== "time"} />
        <div className="flex items-center gap-3">
          {capsLock && (
            <span role="alert" className="rounded-md bg-err px-3 py-1 text-sm font-semibold text-bg">
              Caps Lock açık
            </span>
          )}
          <button
            type="button"
            onClick={newTest}
            className="fade-when-typing rounded-md px-2 py-1 text-sm text-sub hover:text-fg"
            aria-label="Yeni test"
            title="Yeni test (Tab + Enter)"
          >
            ↻ yeni test
          </button>
        </div>
      </div>
      <TypingArea
        ref={areaRef}
        state={state}
        onChar={onChar}
        onBackspace={onBackspace}
        onDeleteWord={onDeleteWord}
        onFocusChange={setFocused}
        onCapsLock={setCapsLock}
        typingRecently={typingRecently}
        overlay={
          !focused && state.words.length > 0 ? (
            <FocusOverlay
              running={state.status === "running"}
              timeMode={state.rule.type === "time"}
              onFocus={() => areaRef.current?.focus()}
            />
          ) : null
        }
      />
      <ShortcutHints />
    </div>
  );
}

function ShortcutHints() {
  const kbd = "rounded bg-panel px-1.5 py-0.5 text-fg";
  return (
    <p className="fade-when-typing mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-sub">
      <span>
        <kbd className={kbd}>Tab</kbd> + <kbd className={kbd}>Enter</kbd> yeni test
      </span>
      <span>
        <kbd className={kbd}>Esc</kbd> yeniden başlat
      </span>
      <span>
        <kbd className={kbd}>Ctrl</kbd>/<kbd className={kbd}>⌥</kbd> + <kbd className={kbd}>Backspace</kbd> kelimeyi sil
      </span>
    </p>
  );
}
