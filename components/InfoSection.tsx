import { APP_NAME } from "@/lib/config";

export function InfoSection() {
  return (
    <section aria-labelledby="info-title" className="fade-when-typing mt-24 grid gap-8 text-sm leading-relaxed text-sub md:grid-cols-3">
      <div>
        <h2 id="info-title" className="mb-2 text-base font-semibold text-fg">
          WPM nedir?
        </h2>
        <p>
          WPM (words per minute), dakikada yazılan kelime sayısıdır. Kelimeler farklı uzunlukta olduğu için standart
          olarak <strong className="text-fg">5 karakter (boşluklar dahil) = 1 kelime</strong> kabul edilir. {APP_NAME},
          Türkçe karakterleri (ç, ğ, ı, İ, ö, ş, ü) birebir karşılaştırır.
        </p>
      </div>
      <div>
        <h2 className="mb-2 text-base font-semibold text-fg">Nasıl hesaplanır?</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="text-fg">Net WPM</strong> = doğru kelimelerin karakterleri ve aralarındaki boşluklar ÷ 5 ÷
            dakika
          </li>
          <li>
            <strong className="text-fg">Ham WPM</strong> = yazılan tüm karakterler ÷ 5 ÷ dakika
          </li>
          <li>
            <strong className="text-fg">Doğruluk</strong> = doğru vuruş ÷ toplam vuruş × 100 (silinen hatalar da sayılır)
          </li>
          <li>
            <strong className="text-fg">Tutarlılık</strong> = 100 − saniyelik hızların değişkenlik katsayısı × 100
          </li>
        </ul>
      </div>
      <div>
        <h2 className="mb-2 text-base font-semibold text-fg">Hızlı yazmak için ipuçları</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>On parmak tekniğini öğren; her parmağın kendi tuşları olsun.</li>
          <li>Parmaklarını ana sıra tuşlarında tut (Q klavyede A S D F – J K L Ş, F klavyede U İ E A – T K M L).</li>
          <li>Ekrana değil metne bak; klavyeye bakmadan yazmayı alışkanlık hâline getir.</li>
          <li>Önce doğruluk, sonra hız: hatasız yazmak hızı kendiliğinden artırır.</li>
          <li>Kısa ama düzenli çalış; her gün 10 dakika büyük fark yaratır.</li>
        </ul>
      </div>
    </section>
  );
}
