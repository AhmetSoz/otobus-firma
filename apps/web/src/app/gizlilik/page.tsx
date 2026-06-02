import Link from 'next/link';

export default function GizlilikPage() {
  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col">
      <header className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-indigo-600 text-sm font-semibold hover:underline flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Ana Sayfaya Dön
          </Link>
          <span className="text-sm font-bold text-gray-900">Gizlilik ve Çerez Politikası</span>
        </div>
      </header>

      <main className="flex-grow max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 space-y-6 text-sm text-slate-600 leading-relaxed font-medium">
          <h1 className="text-2xl font-black text-slate-800 border-b border-gray-100 pb-3">Gizlilik ve Çerez Politikası</h1>
          
          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">1. Gizlilik İlkelerimiz</h2>
            <p>
              Otobüs Platformu olarak, üyelerimizin ve ziyaretçilerimizin kişisel gizlilik haklarına saygı duyuyoruz. Web sitemiz üzerinden girdiğiniz tüm bilgiler (kullanıcı bilgileri, yolcu detayları, iletişim numaraları), en yüksek güvenlik standartlarına sahip sunucularda şifrelenmiş olarak saklanır. Ödeme esnasında girilen kredi kartı bilgileri altyapımızda kesinlikle saklanmamakta ve doğrudan banka/ödeme kuruluşu (iyzico) sistemlerine iletilmektedir.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">2. Çerez (Cookie) Kullanımı</h2>
            <p>
              Web sitemizin düzgün çalışması, tercihlerinizi hatırlaması (örn. arama yaptığınız kalkış/varış şehirleri) ve kullanıcı deneyiminin iyileştirilmesi amacıyla çerezler kullanmaktayız. Çerezler, tarayıcınız aracılığıyla bilgisayarınıza veya mobil cihazınıza kaydedilen küçük metin dosyalarıdır.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">3. Çerez Türleri</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Zorunlu Çerezler:</strong> Sitenin çalışması ve oturum açma, bilet arama, koltuk seçimi gibi temel işlevler için zorunludur.</li>
              <li><strong>Tercih Çerezleri:</strong> Dil seçiminiz, arama geçmişiniz gibi tercihlerinizi hatırlamamızı sağlar.</li>
              <li><strong>Analitik Çerezler:</strong> Ziyaretçilerin siteyi nasıl kullandığını analiz ederek performansı artırmamıza yardımcı olur.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">4. Çerezleri Nasıl Kontrol Edebilirsiniz?</h2>
            <p>
              Tarayıcınızın ayarlarını değiştirerek çerezleri reddedebilir veya çerez geldiğinde sizi uyarmasını sağlayabilirsiniz. Ancak zorunlu çerezleri engellemeniz durumunda bilet satın alma ve koltuk haritası gibi dinamik işlemler düzgün çalışmayabilir.
            </p>
          </section>
        </div>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-6 border-t border-slate-800 text-center text-xs font-semibold">
        © 2026 OTOBÜSPLATFORMU · Gizlilik ve Çerez Politikası
      </footer>
    </div>
  );
}
