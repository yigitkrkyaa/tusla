import type { ComputedResult } from "./stats";
import type { Difficulty, Language } from "./text-generator";
import type { TestMode } from "./storage";

export interface TestMeta {
  mode: TestMode;
  modeValue: number;
  language: Language;
  difficulty: Difficulty;
  punctuation: boolean;
  numbers: boolean;
}

export interface FinishedTest {
  result: ComputedResult;
  meta: TestMeta;
  errorsByChar: Record<string, number>;
  errorsByWord: Record<string, number>;
  words: string[];
  isPersonalBest: boolean;
  date: string;
}

export function modeLabel(meta: Pick<TestMeta, "mode" | "modeValue" | "language">): string {
  const lang = meta.language === "tr" ? "Türkçe" : "İngilizce";
  if (meta.mode === "time") return `Süre ${meta.modeValue} sn · ${lang}`;
  if (meta.mode === "words") return `${meta.modeValue} kelime · ${lang}`;
  return `Cümle · ${lang}`;
}
