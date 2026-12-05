import { describe, expect, it } from "vitest";
import { capitalize, charsEqual, hasTurkishChars, nfc, splitChars, trLower, trUpper } from "@/lib/turkish";

describe("turkish", () => {
  it("İ/i ve I/ı dönüşümleri", () => {
    expect(trLower("İSTANBUL")).toBe("istanbul");
    expect(trLower("ILIK")).toBe("ılık");
    expect(trUpper("istanbul")).toBe("İSTANBUL");
    expect(trUpper("ılık")).toBe("ILIK");
    expect(capitalize("istanbul")).toBe("İstanbul");
    expect(capitalize("ırmak")).toBe("Irmak");
    expect(capitalize("istanbul", "en-US")).toBe("Istanbul");
  });

  it("NFC normalizasyonu", () => {
    const decomposed = "s\u0327o\u0308yle";
    expect(decomposed).not.toBe("şöyle");
    expect(nfc(decomposed)).toBe("şöyle");
    expect(charsEqual(decomposed, "şöyle")).toBe(true);
    expect(splitChars(decomposed)).toEqual(["ş", "ö", "y", "l", "e"]);
  });

  it("Türkçe karakter tespiti", () => {
    expect(hasTurkishChars("ağaç")).toBe(true);
    expect(hasTurkishChars("masa")).toBe(false);
  });
});
