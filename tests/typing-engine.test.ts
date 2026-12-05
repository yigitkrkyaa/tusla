import { describe, expect, it } from "vitest";
import {
  countChars,
  createEngine,
  engineReducer,
  engineResult,
  hardestWords,
  type EngineAction,
  type EngineState,
  type FinishRule,
} from "@/lib/typing-engine";

function run(words: string[], rule: FinishRule, actions: (EngineAction | string)[]): EngineState {
  let state = createEngine(words, rule);
  let now = 1000;
  for (const a of actions) {
    now += 100;
    if (typeof a === "string") {
      for (const ch of Array.from(a)) {
        state = engineReducer(state, { type: "input", char: ch, now });
        now += 100;
      }
    } else {
      state = engineReducer(state, a);
    }
  }
  return state;
}

const words = { type: "words" } as const;

describe("typing-engine", () => {
  it("ilk tuşla başlar, boş kelimede boşluk bir şey yapmaz", () => {
    let s = createEngine(["bir", "iki"], words);
    s = engineReducer(s, { type: "input", char: " ", now: 5 });
    expect(s.status).toBe("idle");
    s = engineReducer(s, { type: "input", char: "b", now: 10 });
    expect(s.status).toBe("running");
    expect(s.startTime).toBe(10);
    s = engineReducer(s, { type: "backspace", now: 11 });
    s = engineReducer(s, { type: "input", char: " ", now: 12 });
    expect(s.current).toBe(0);
  });

  it("doğru, yanlış ve fazla karakterleri işler", () => {
    const s = run(["ağaç", "su"], words, ["ağxçzz"]);
    expect(s.inputs[0]).toBe("ağxçzz");
    expect(s.totalKeystrokes).toBe(6);
    expect(s.correctKeystrokes).toBe(3);
    const c = countChars(s.words, s.inputs, s.current, false);
    expect(c).toEqual({ correct: 3, incorrect: 1, missed: 0, extra: 2 });
    expect(s.errorsByChar["a"]).toBe(1);
    expect(s.errorsByWord["ağaç"]).toBe(3);
  });

  it("boşlukla sonraki kelimeye geçer, eksik karakterleri sayar", () => {
    const s = run(["şöyle", "bir"], words, ["şö "]);
    expect(s.current).toBe(1);
    const c = countChars(s.words, s.inputs, s.current, false);
    expect(c.missed).toBe(3);
    expect(c.correct).toBe(2);
    expect(s.errorsByChar["y"]).toBe(1);
  });

  it("hatalı önceki kelimeye backspace ile döner, doğru kelimeye dönmez", () => {
    let s = run(["ılık", "su", "iç"], words, ["ılık su "]);
    expect(s.current).toBe(2);
    s = engineReducer(s, { type: "backspace", now: 99999 });
    expect(s.current).toBe(2);

    s = run(["ılık", "su", "iç"], words, ["ılak "]);
    expect(s.current).toBe(1);
    s = engineReducer(s, { type: "backspace", now: 99999 });
    expect(s.current).toBe(0);
    expect(s.inputs[0]).toBe("ılak");
    s = engineReducer(s, { type: "backspace", now: 99999 });
    expect(s.inputs[0]).toBe("ıla");
  });

  it("Ctrl+Backspace bütün kelimeyi siler", () => {
    let s = run(["istanbul", "ankara"], words, ["ista"]);
    s = engineReducer(s, { type: "deleteWord", now: 99999 });
    expect(s.inputs[0]).toBe("");
    s = run(["istanbul", "ankara"], words, ["istx ", "an"]);
    s = engineReducer(s, { type: "deleteWord", now: 99999 });
    expect(s.inputs[1]).toBe("");
    s = engineReducer(s, { type: "deleteWord", now: 99999 });
    expect(s.current).toBe(0);
    expect(s.inputs[0]).toBe("");
  });

  it("kelime modu: son kelime doğru yazılınca biter", () => {
    const s = run(["bir", "iki"], words, ["bir iki"]);
    expect(s.status).toBe("finished");
    const r = engineResult(s, 0);
    expect(r.accuracy).toBe(100);
    expect(r.chars.correct).toBe(7);
  });

  it("kelime modu: son kelimede boşlukla da biter", () => {
    const s = run(["bir", "iki"], words, ["bir ikx "]);
    expect(s.status).toBe("finished");
    expect(engineResult(s, 0).chars.incorrect).toBe(1);
  });

  it("süre modu: süre dolunca biter, bitiş süresi sınırda kalır", () => {
    let s = createEngine(["bir", "iki", "üç"], { type: "time", ms: 15_000 });
    s = engineReducer(s, { type: "input", char: "b", now: 0 });
    s = engineReducer(s, { type: "tick", now: 14_999 });
    expect(s.status).toBe("running");
    s = engineReducer(s, { type: "tick", now: 40_000 });
    expect(s.status).toBe("finished");
    expect(s.endTime).toBe(15_000);
    expect(engineResult(s, 50_000).durationMs).toBe(15_000);
  });

  it("süre modunda son kelime bitince sonlanmaz", () => {
    const s = run(["bir"], { type: "time", ms: 60_000 }, ["bir"]);
    expect(s.status).toBe("running");
  });

  it("NFC normalizasyonu: birleşik karakterleri eşleştirir", () => {
    const decomposed = "s\u0327"; // s + combining cedilla
    const s = run(["şu"], words, [decomposed.normalize("NFC"), "u"]);
    expect(s.status).toBe("finished");
    let t = createEngine(["şu"], words);
    t = engineReducer(t, { type: "input", char: decomposed, now: 1 });
    expect(t.correctKeystrokes).toBe(1);
  });

  it("en çok zorlanılan kelimeler", () => {
    expect(hardestWords({ a: 1, b: 3, c: 2, "": 9 }, 2)).toEqual([
      { word: "b", errors: 3 },
      { word: "c", errors: 2 },
    ]);
  });
});
