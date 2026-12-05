import { describe, expect, it } from "vitest";
import wordsTr from "@/data/words-tr.json";
import wordsEn from "@/data/words-en.json";
import {
  addPunctuation,
  generateSentences,
  generateWords,
  getWordPool,
  pickWords,
  type TextOptions,
} from "@/lib/text-generator";

function seeded(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const base: TextOptions = { language: "tr", difficulty: "normal", punctuation: false, numbers: false };

describe("text-generator", () => {
  it("kelime listeleri en az 1000 kelime ve Türkçe karakter içerir", () => {
    expect(wordsTr.words.length).toBeGreaterThanOrEqual(1000);
    expect(wordsEn.words.length).toBeGreaterThanOrEqual(1000);
    expect(new Set(wordsTr.words).size).toBe(wordsTr.words.length);
    for (const ch of ["ç", "ğ", "ı", "ö", "ş", "ü"]) {
      expect(wordsTr.words.some((w) => w.includes(ch))).toBe(true);
    }
  });

  it("aynı kelime art arda gelmez", () => {
    const rng = seeded();
    const out = pickWords(["a", "b"], 500, rng);
    for (let i = 1; i < out.length; i++) expect(out[i]).not.toBe(out[i - 1]);
    const more = pickWords(["a", "b"], 1, () => 0, "a");
    expect(more[0]).toBe("b");
    const gen = generateWords(1000, { ...base, difficulty: "easy" }, seeded(7));
    for (let i = 1; i < gen.length; i++) expect(gen[i]).not.toBe(gen[i - 1]);
  });

  it("zorluk seviyesine göre doğru havuz", () => {
    expect(getWordPool("tr", "easy")).toEqual(wordsTr.words.slice(0, 200));
    expect(getWordPool("tr", "normal")).toEqual(wordsTr.words.slice(0, 1000));
    const hard = getWordPool("tr", "hard");
    expect(hard.every((w) => wordsTr.hard.includes(w) || Array.from(w).length >= 8)).toBe(true);
    const easy = new Set(getWordPool("en", "easy"));
    const out = generateWords(200, { ...base, language: "en", difficulty: "easy" }, seeded(3));
    expect(out.every((w) => easy.has(w))).toBe(true);
  });

  it("sayı seçeneği sayılar ekler", () => {
    const off = generateWords(300, base, seeded(1));
    expect(off.some((w) => /\d/.test(w))).toBe(false);
    const on = generateWords(300, { ...base, numbers: true }, seeded(1));
    expect(on.some((w) => /^\d+$/.test(w))).toBe(true);
  });

  it("noktalama seçeneği büyük harf ve noktalama ekler (tr-TR)", () => {
    const off = generateWords(200, base, seeded(2));
    expect(off.some((w) => /[.,;:?!]/.test(w))).toBe(false);
    const on = generateWords(200, { ...base, punctuation: true }, seeded(2));
    expect(on.some((w) => /[.?!]$/.test(w))).toBe(true);
    expect(/[.?!]$/.test(on[on.length - 1])).toBe(true);
    const caps = addPunctuation(["istanbul", "güzel"], "tr", () => 0.99);
    expect(caps[0]).toBe("İstanbul");
  });

  it("cümle modu özgün cümlelerden paragraf üretir", () => {
    const out = generateSentences(30, { ...base, punctuation: true }, seeded(5));
    expect(out.length).toBeGreaterThanOrEqual(30);
    expect(out.some((w) => /[.?!]$/.test(w))).toBe(true);
    const plain = generateSentences(30, base, seeded(5));
    expect(plain.some((w) => /[.,;:?!']/.test(w))).toBe(false);
  });
});
