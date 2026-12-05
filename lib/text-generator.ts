import wordsTr from "@/data/words-tr.json";
import wordsEn from "@/data/words-en.json";
import sentencesTr from "@/data/sentences-tr.json";
import sentencesEn from "@/data/sentences-en.json";
import { capitalize, nfc, trLower } from "./turkish";

export type Language = "tr" | "en";
export type Difficulty = "easy" | "normal" | "hard";

export interface TextOptions {
  language: Language;
  difficulty: Difficulty;
  punctuation: boolean;
  numbers: boolean;
}

export type Rng = () => number;

interface WordData {
  words: string[];
  hard: string[];
}

const WORD_DATA: Record<Language, WordData> = { tr: wordsTr, en: wordsEn };
const SENTENCE_DATA: Record<Language, string[]> = {
  tr: [...sentencesTr.original, ...sentencesTr.proverbs],
  en: [...sentencesEn.original, ...sentencesEn.proverbs],
};

export const EASY_POOL_SIZE = 200;
export const NORMAL_POOL_SIZE = 1000;
export const HARD_MIN_LENGTH = 8;

const LOCALES: Record<Language, string> = { tr: "tr-TR", en: "en-US" };

export function getWordPool(language: Language, difficulty: Difficulty): string[] {
  const data = WORD_DATA[language];
  if (difficulty === "easy") return data.words.slice(0, EASY_POOL_SIZE);
  if (difficulty === "normal") return data.words.slice(0, NORMAL_POOL_SIZE);
  const longCommon = data.words.filter((w) => Array.from(w).length >= HARD_MIN_LENGTH);
  return Array.from(new Set([...data.hard, ...longCommon]));
}

function pick<T>(items: T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

/** Picks `count` words at random, never repeating the same word twice in a row. */
export function pickWords(pool: string[], count: number, rng: Rng = Math.random, previous?: string): string[] {
  const result: string[] = [];
  let last = previous;
  for (let i = 0; i < count; i++) {
    let word = pick(pool, rng);
    let guard = 0;
    while (pool.length > 1 && word === last && guard < 20) {
      word = pick(pool, rng);
      guard++;
    }
    if (pool.length > 1 && word === last) word = pool[(pool.indexOf(word) + 1) % pool.length];
    result.push(word);
    last = word;
  }
  return result;
}

export function randomNumber(rng: Rng): string {
  const digits = 1 + Math.floor(rng() * 4);
  const min = digits === 1 ? 0 : 10 ** (digits - 1);
  const max = 10 ** digits - 1;
  return String(min + Math.floor(rng() * (max - min + 1)));
}

export function addNumbers(words: string[], rng: Rng, ratio = 0.12): string[] {
  return words.map((w) => (rng() < ratio ? randomNumber(rng) : w));
}

const END_MARKS = [".", ".", ".", "?", "!"];
const MID_MARKS = [",", ",", ",", ";", ":"];

/** Groups words into sentences: capitalizes the first word and adds punctuation. */
export function addPunctuation(words: string[], language: Language, rng: Rng, sentenceStart = true): string[] {
  const locale = LOCALES[language];
  const out: string[] = [];
  let startNext = sentenceStart;
  let sinceStart = 0;
  for (let i = 0; i < words.length; i++) {
    let w = words[i];
    if (startNext) {
      w = capitalize(w, locale);
      startNext = false;
      sinceStart = 0;
    }
    sinceStart++;
    const isLast = i === words.length - 1;
    if (isLast || (sinceStart >= 4 && rng() < 0.18)) {
      w += pick(END_MARKS, rng);
      startNext = true;
    } else if (sinceStart >= 2 && rng() < 0.1) {
      w += pick(MID_MARKS, rng);
    }
    out.push(w);
  }
  return out;
}

export function generateWords(count: number, options: TextOptions, rng: Rng = Math.random, previous?: string): string[] {
  let words = pickWords(getWordPool(options.language, options.difficulty), count, rng, previous);
  if (options.numbers) words = addNumbers(words, rng);
  if (options.punctuation) words = addPunctuation(words, options.language, rng, previous === undefined || /[.?!]$/.test(previous));
  return words.map(nfc);
}

export function stripPunctuation(text: string, language: Language): string {
  const lower = language === "tr" ? trLower(text) : text.toLocaleLowerCase(LOCALES[language]);
  return lower.replace(/[.,;:!?'"’“”()-]/g, "").replace(/\s+/g, " ").trim();
}

export function getSentencePool(language: Language, difficulty: Difficulty): string[] {
  const all = [...SENTENCE_DATA[language]].sort((a, b) => a.length - b.length);
  const third = Math.ceil(all.length / 3);
  if (difficulty === "easy") return all.slice(0, third * 2);
  if (difficulty === "hard") return all.slice(third);
  return all;
}

/** Builds a short paragraph from original sentences and proverbs. */
export function generateSentences(minWords: number, options: TextOptions, rng: Rng = Math.random): string[] {
  const pool = getSentencePool(options.language, options.difficulty);
  const words: string[] = [];
  let last: string | undefined;
  while (words.length < minWords) {
    const [sentence] = pickWords(pool, 1, rng, last);
    last = sentence;
    let text = options.punctuation ? sentence : stripPunctuation(sentence, options.language);
    if (options.numbers) text = addNumbers(text.split(" "), rng, 0.08).join(" ");
    words.push(...text.split(/\s+/).filter(Boolean));
  }
  return words.map(nfc);
}
