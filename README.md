# Tuşla – Türkçe Yazma Hızı Testi (WPM)

[![CI](https://github.com/yigitkrkyaa/tusla/actions/workflows/ci.yml/badge.svg)](https://github.com/yigitkrkyaa/tusla/actions/workflows/ci.yml)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue.svg)](LICENSE)

Türkçe ve İngilizce metinlerle **yazma hızını (WPM)** ve **doğruluğunu** ölçen, tamamen tarayıcıda çalışan bir web uygulaması. Reklam, takip, giriş/kayıt yok; sonuçlar sadece senin tarayıcında (localStorage) saklanır.

> Uygulamanın adı tek bir sabitte tutulur: [`lib/config.ts`](lib/config.ts) içindeki `APP_NAME`.

## Özellikler

- **Modlar:** süre (15 / 30 / 60 / 120 sn), kelime (10 / 25 / 50 / 100), cümle (özgün cümleler ve Türk atasözleri)
- **Dil:** Türkçe (1187 kelime) ve İngilizce (1166 kelime)
- **Seçenekler:** noktalama, sayılar, kolay / normal / zor zorluk
- **Türkçe karakter desteği:** `ç ğ ı İ ö ş ü` doğru değerlendirilir (`tr-TR` yerel ayarı, NFC normalizasyonu); Q ve F klavyede aynı şekilde çalışır (`event.key` kullanılır, `event.code` değil)
- **Ölçümler:** net WPM, ham WPM, doğruluk, tutarlılık, CPM; yanlış / eksik / fazla karakter ayrı sayılır
- **Sonuç ekranı:** saniye saniye WPM ve hata grafiği, Türkçe Q/F klavye ısı haritası, en çok zorlanılan 5 kelime, kişisel rekor kutlaması, PNG sonuç kartı ve Web Share API ile paylaşım
- **İstatistikler (`/istatistik`):** mod bazında rekorlar, son 50 testin gelişim grafiği ve hareketli ortalaması, toplamlar, tüm zamanların ısı haritası, JSON dışa/içe aktarma
- **Kısayollar:** `Tab` + `Enter` yeni test, `Esc` yeniden başlat, `Ctrl`+`Backspace` (Mac'te `Alt`+`Backspace`) kelimeyi sil
- **Hile önleme:** yapıştırma, sürükle-bırak ve otomatik düzeltme engellenir; şüpheli sonuçlar (ham WPM > 300 veya robotik derecede düzenli vuruşlar) işaretlenir ve rekora sayılmaz
- **Temalar:** koyu, açık, sepya, yüksek kontrast; yazı boyutu ve tuş sesi ayarı
- **Erişilebilirlik:** klavyeyle tam kullanım, ekran okuyucu etiketleri, `prefers-reduced-motion` desteği, hatalar renge ek olarak alt çizgiyle gösterilir
- **PWA:** manifest ve service worker ile çevrimdışı çalışır

## Hesaplama yöntemi

Standart olarak **5 karakter (boşluklar dahil) = 1 kelime** kabul edilir. Tüm hesaplar [`lib/stats.ts`](lib/stats.ts) içinde saf fonksiyonlardır; ara hesaplarda yuvarlama yapılmaz, sadece gösterilen sonuçlar tam sayıya yuvarlanır. Zamanlama `performance.now()` ile yapılır.

| Ölçüm | Formül |
| --- | --- |
| Net WPM | (doğru kelimelerin karakterleri + aralarındaki boşluklar) ÷ 5 ÷ dakika |
| Ham WPM | yazılan tüm karakterler ÷ 5 ÷ dakika |
| CPM | net WPM ile aynı karakterler ÷ dakika |
| Doğruluk | doğru tuş vuruşu ÷ toplam tuş vuruşu × 100 (sonradan silinen hatalar da sayılır) |
| Tutarlılık | 100 − (saniyelik WPM değerlerinin değişkenlik katsayısı × 100), en az 0 |

Örnek: 60 saniyede 250 doğru karakter → 250 ÷ 5 ÷ 1 = **50 WPM**.

## Yerelde çalıştırma

Gereksinimler: **Node.js 20+** ve **pnpm 9** (`corepack enable` ile etkinleştirebilirsin).

```bash
git clone https://github.com/yigitkrkyaa/tusla.git
cd tusla
pnpm install
pnpm dev          # http://localhost:3000
```

Diğer komutlar:

```bash
pnpm lint         # ESLint
pnpm typecheck    # TypeScript (strict)
pnpm test         # Vitest
pnpm build        # production derlemesi
pnpm start        # derlenmiş uygulamayı çalıştırır
```

## Vercel'e deploy

1. [vercel.com](https://vercel.com) adresinde GitHub hesabınla giriş yap.
2. **Add New… → Project** seç ve listeden `tusla` reposunu **Import** et.
3. Framework olarak **Next.js** otomatik algılanır; kurulum ve derleme komutları `vercel.json` içinde tanımlıdır (`pnpm install --frozen-lockfile`, `pnpm build`). Ayar değiştirmene gerek yok.
4. (İsteğe bağlı) **Environment Variables** bölümüne `NEXT_PUBLIC_SITE_URL` ekle (ör. `https://tusla.vercel.app`). Eklemezsen Vercel'in production adresi otomatik kullanılır. Bu değer sitemap, robots ve Open Graph adreslerinde kullanılır.
5. **Deploy**'a tıkla. Birkaç dakika sonra site yayında olur.
6. Bundan sonra `main` dalına yapılan her push otomatik olarak production'a, diğer dallar ve PR'lar önizleme (preview) adresine deploy edilir.

Özel alan adı için: Proje → **Settings → Domains** → alan adını ekle ve gösterilen DNS kayıtlarını alan adı sağlayıcında tanımla.

## Proje yapısı

```
app/                 Sayfalar (App Router), metadata, OG görseli, sitemap, robots, manifest
  istatistik/        İstatistik sayfası
components/          Arayüz bileşenleri (yazma alanı, sonuç ekranı, grafik, ısı haritası…)
data/                Kelime listeleri ve cümleler (JSON)
lib/
  config.ts          Uygulama adı ve site adresi
  stats.ts           WPM, doğruluk, tutarlılık hesapları (saf fonksiyonlar)
  typing-engine.ts   Yazma motoru (reducer)
  text-generator.ts  Metin üretici
  turkish.ts         Türkçe karakter yardımcıları
  storage.ts         localStorage + zod şemaları
public/              Service worker ve ikonlar
tests/               Vitest testleri
```

## Metin kaynakları

Cümleler bu proje için özgün olarak yazılmıştır; atasözleri ve deyimler halk kültürünün ortak mirasıdır. Kitap, şarkı sözü veya makale alıntısı kullanılmamıştır.

## Lisans

[MIT](LICENSE)
