import { memo } from "react";
import { splitChars } from "@/lib/turkish";

interface WordProps {
  index: number;
  word: string;
  input: string | undefined;
  status: "past" | "active" | "future";
}

function WordImpl({ index, word, input, status }: WordProps) {
  const target = splitChars(word);
  const typed = splitChars(input ?? "");
  const length = Math.max(target.length, typed.length);
  const hasError = status === "past" && input !== word;
  const chars = [];
  for (let i = 0; i < length; i++) {
    const t = target[i];
    const c = typed[i];
    let className = "text-sub";
    let state = "pending";
    if (t === undefined) {
      className = "char-extra";
      state = "extra";
    } else if (c !== undefined) {
      className = c === t ? "text-fg" : "char-incorrect";
      state = c === t ? "correct" : "incorrect";
    } else if (status === "past") {
      state = "missed";
    }
    chars.push(
      <span key={i} className={className} data-state={state}>
        {t ?? c}
      </span>,
    );
  }
  return (
    <span
      data-word-index={index}
      className={`relative mr-[0.6em] inline-block whitespace-nowrap ${hasError ? "word-error" : ""}`}
    >
      {chars}
    </span>
  );
}

export const Word = memo(WordImpl);
