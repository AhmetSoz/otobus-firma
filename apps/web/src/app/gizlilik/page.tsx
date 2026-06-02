import { LegalPageLayout } from '../../components/LegalPageLayout';

export default function GizlilikPage() {
  return (
    <LegalPageLayout title="Gizlilik ve Çerez Politikası">
      <h1 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3 mb-6">
        Gizlilik ve Çerez Politikası
      </h1>

      <div className="space-y-6">
        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">1. Gizlilik İlkelerimiz</h2>
          <p>
            Anadolu Seyahat olarak, üyelerimizin ve ziyaretçilerimizin kişisel gizlilik haklarına saygı duyuyoruz. Web sitemiz üzerinden girdiğiniz tüm bilgiler (kullanıcı bilgileri, yolcu detayları, iletişim numaraları), en yüksek güvenlik standartlarına sahip sunucularda şifrelenmiş olarak saklanır. Ödeme esnasında girilen kredi kartı bilgileri altyapımızda kesinlikle saklanmamakta ve doğrudan banka/ödeme kuruluşu (iyzico) sistemlerine iletilmektedir.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">2. Çerez (Cookie) Kullanımı</h2>
          <p>
            Web sitemizin düzgün çalışması, tercihlerinizi hatırlaması (örn. arama yaptığınız kalkış/varış şehirleri) ve kullanıcı deneyiminin iyileştirilmesi amacıyla çerezler kullanmaktayız. Çerezler, tarayıcınız aracılığıyla bilgisayarınıza veya mobil cihazınıza kaydedilen küçük metin dosyalarıdır.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">3. Çerez Türleri</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Zorunlu Çerezler:</strong> Sitenin çalışması ve oturum açma, bilet arama, koltuk seçimi gibi temel işlevler için zorunludur.</li>
            <li><strong>Tercih Çerezleri:</strong> Dil seçiminiz, arama geçmişiniz gibi tercihlerinizi hatırlamamızı sağlar.</li>
            <li><strong>Analitik Çerezler:</strong> Ziyaretçilerin siteyi nasıl kullandığını analiz ederek performansı artırmamıza yardımcı olur.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">4. Çerezleri Nasıl Kontrol Edebilirsiniz?</h2>
          <p>
            Tarayıcınızın ayarlarını değiştirerek çerezleri reddedebilir veya çerez geldiğinde sizi uyarmasını sağlayabilirsiniz. Ancak zorunlu çerezleri engellemeniz durumunda bilet satın alma ve koltuk haritası gibi dinamik işlemler düzgün çalışmayabilir.
          </p>
        </section>
      </div>
    </LegalPageLayout>
  );
}
