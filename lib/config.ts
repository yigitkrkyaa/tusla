export const APP_NAME = "Tuşla";
export const APP_TAGLINE = "Türkçe Yazma Hızı Testi (WPM)";
export const APP_DESCRIPTION =
  "Türkçe ve İngilizce metinlerle yazma hızını (WPM) ve doğruluğunu ölç. Süre, kelime ve cümle modları; Q ve F klavye desteği; reklamsız, takipsiz.";

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
