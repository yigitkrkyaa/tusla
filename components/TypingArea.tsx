"use client";

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { EngineState } from "@/lib/typing-engine";
import { splitChars } from "@/lib/turkish";
import { Caret } from "./Caret";
import { Word } from "./Word";

const SENTINEL = " ";
const VISIBLE_LINES = 3;

export interface TypingAreaHandle {
  focus: () => void;
}

interface TypingAreaProps {
  state: EngineState;
  onChar: (char: string) => void;
  onBackspace: () => void;
  onDeleteWord: () => void;
  onFocusChange: (focused: boolean) => void;
  onCapsLock: (on: boolean) => void;
  typingRecently: boolean;
  overlay?: React.ReactNode;
}

export const TypingArea = forwardRef<TypingAreaHandle, TypingAreaProps>(function TypingArea(
  { state, onChar, onBackspace, onDeleteWord, onFocusChange, onCapsLock, typingRecently, overlay },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [caret, setCaret] = useState({ x: 0, y: 0, h: 32 });
  const [offset, setOffset] = useState(0);
  const [lineHeight, setLineHeight] = useState(48);
  const composing = useRef(false);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus({ preventScroll: true }),
  }));

  const { current, inputs, words } = state;
  useLayoutEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const wordEl = inner.querySelector<HTMLElement>(`[data-word-index="${current}"]`);
    if (!wordEl) return;
    const lh = wordEl.offsetHeight || 48;
    setLineHeight(lh);
    const top = wordEl.offsetTop;
    setOffset(top >= lh ? top - lh : 0);
    const chars = wordEl.children;
    const typedLen = splitChars(inputs[current] ?? "").length;
    let x = wordEl.offsetLeft;
    if (typedLen < chars.length) {
      x += (chars[typedLen] as HTMLElement).offsetLeft;
    } else if (chars.length > 0) {
      const last = chars[chars.length - 1] as HTMLElement;
      x += last.offsetLeft + last.offsetWidth;
    }
    setCaret({ x, y: top + lh * 0.12, h: lh * 0.76 });
  }, [current, inputs, words.length]);

  const resetInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.value = SENTINEL;
    el.setSelectionRange(1, 1);
  };

  const flushValue = (el: HTMLInputElement) => {
    const value = el.value.startsWith(SENTINEL) ? el.value.slice(SENTINEL.length) : el.value;
    for (const ch of Array.from(value.normalize("NFC"))) onChar(ch);
    resetInput();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onCapsLock(e.getModifierState?.("CapsLock") ?? false);
    if (e.key === "Tab" || e.key === "Escape" || e.key === "Enter") return;
    if (e.nativeEvent.isComposing || e.key === "Process" || e.key === "Unidentified" || e.key === "Dead") return;
    if (e.key === "Backspace") {
      e.preventDefault();
      if (e.ctrlKey || e.altKey || e.metaKey) onDeleteWord();
      else onBackspace();
      return;
    }
    const isShortcut = (e.ctrlKey && !e.altKey) || e.metaKey;
    if (!isShortcut && Array.from(e.key).length === 1) {
      e.preventDefault();
      onChar(e.key);
    }
  };

  const handleInput = (e: React.FormEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const native = e.nativeEvent as InputEvent;
    if (composing.current || native.isComposing) return;
    const type = native.inputType ?? "";
    if (type === "insertFromPaste" || type === "insertFromDrop") {
      resetInput();
      return;
    }
    if (type.startsWith("delete")) {
      if (type === "deleteWordBackward") onDeleteWord();
      else onBackspace();
      resetInput();
      return;
    }
    flushValue(el);
  };

  const block = (e: React.SyntheticEvent) => e.preventDefault();

  return (
    <div
      className="relative w-full cursor-text select-none"
      onMouseDown={(e) => {
        e.preventDefault();
        inputRef.current?.focus({ preventScroll: true });
      }}
    >
      <input
        ref={inputRef}
        defaultValue={SENTINEL}
        className="absolute left-0 top-0 h-px w-px opacity-0"
        aria-label="Yazma alanı. Metni yazmaya başla."
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        inputMode="text"
        enterKeyHint="next"
        onKeyDown={handleKeyDown}
        onKeyUp={(e) => onCapsLock(e.getModifierState?.("CapsLock") ?? false)}
        onInput={handleInput}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={(e) => {
          composing.current = false;
          flushValue(e.currentTarget);
        }}
        onPaste={block}
        onDrop={block}
        onCut={block}
        onFocus={() => {
          resetInput();
          onFocusChange(true);
        }}
        onBlur={() => onFocusChange(false)}
      />
      <div
        className="relative overflow-hidden font-mono leading-[1.6]"
        style={{ height: lineHeight * VISIBLE_LINES, fontSize: "var(--typing-size)" }}
        onDragStart={block}
      >
        <div ref={innerRef} className="words-inner relative" style={{ transform: `translateY(${-offset}px)` }}>
          {state.words.map((w, i) => (
            <Word
              key={i}
              index={i}
              word={w}
              input={i <= state.current ? state.inputs[i] : undefined}
              status={i < state.current ? "past" : i === state.current ? "active" : "future"}
            />
          ))}
          {state.status !== "finished" && (
            <Caret x={caret.x} y={caret.y} height={caret.h} blink={!typingRecently} />
          )}
        </div>
      </div>
      {overlay}
    </div>
  );
});
