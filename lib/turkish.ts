export const TR_LOCALE = "tr-TR";

export function nfc(text: string): string {
  return text.normalize("NFC");
}

export function trLower(text: string): string {
  return text.toLocaleLowerCase(TR_LOCALE);
}

export function trUpper(text: string): string {
  return text.toLocaleUpperCase(TR_LOCALE);
}

export function capitalize(word: string, locale: string = TR_LOCALE): string {
  if (!word) return word;
  const [first, ...rest] = Array.from(word);
  return first.toLocaleUpperCase(locale) + rest.join("");
}

export function charsEqual(a: string, b: string): boolean {
  return nfc(a) === nfc(b);
}

export function splitChars(text: string): string[] {
  return Array.from(nfc(text));
}

export const TURKISH_SPECIAL_CHARS = ["ç", "ğ", "ı", "İ", "ö", "ş", "ü", "Ç", "Ğ", "Ö", "Ş", "Ü"];

export function hasTurkishChars(text: string): boolean {
  return TURKISH_SPECIAL_CHARS.some((c) => text.includes(c));
}
