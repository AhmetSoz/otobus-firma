import Link from 'next/link';

export default function KvkkPage() {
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
          <span className="text-sm font-bold text-gray-900">KVKK Aydınlatma Metni</span>
        </div>
      </header>

      <main className="flex-grow max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 space-y-6 text-sm text-slate-600 leading-relaxed font-medium">
          <h1 className="text-2xl font-black text-slate-800 border-b border-gray-100 pb-3">6698 Sayılı KVKK Kapsamında Aydınlatma Metni</h1>
          
          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">1. Veri Sorumlusu</h2>
            <p>
              Otobüs Platformu ("Şirket") olarak, kişisel verilerinizin güvenliğine ve gizliliğine büyük önem vermekteyiz. 6698 sayılı Kişisel Verilerin Korunması Kanunu ("Kanun") uyarınca, veri sorumlusu sıfatıyla kişisel verilerinizi aşağıda açıklanan çerçevede işlemekteyiz.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">2. İşlenen Kişisel Verileriniz</h2>
            <p>
              Biletleme işlemleriniz kapsamında; adınız, soyadınız, T.C. kimlik numaranız, pasaport numaranız (yabancı yolcular için), cinsiyetiniz, cep telefonu numaranız ve e-posta adresiniz işlenmektedir. Ayrıca yasal zorunluluk kapsamında yolculuk detaylarınız (koltuk no, kalkış/varış noktası ve saati) U-ETDS bildirimleri için kaydedilmektedir.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">3. Kişisel Verilerin İşlenme Amaçları</h2>
            <p>Ki Many kişisel verileriniz aşağıdaki amaçlarla işlenmektedir:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Otobüs bileti rezervasyon ve satış işlemlerinin gerçekleştirilmesi,</li>
              <li>Seyahat esnasında kimlik doğrulamanın yapılması ve koltuk güvenliğinin sağlanması,</li>
              <li>Ulaştırma Bakanlığı U-ETDS sistemine mevzuat gereği yasal bildirimlerin yapılması,</li>
              <li>Ödeme işlemlerinin (iyzico güvencesiyle) ve e-Arşiv faturalandırma süreçlerinin yürütülmesi,</li>
              <li>Herhangi bir sefer değişikliği veya iptalinde yolcu ile iletişim kurulması.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">4. Kişisel Verilerin Aktarıldığı Taraflar</h2>
            <p>
              İşlenen kişisel verileriniz, yasal yükümlülüklerin yerine getirilmesi amacıyla T.C. Ulaştırma ve Altyapı Bakanlığı (U-ETDS sistemi aracılığıyla), yetkili kamu kurum ve kuruluşları ile ödeme güvenliğinin sağlanması amacıyla iş ortaklarımız (iyzico vb.) ve e-Fatura entegratörümüz ile paylaşılmaktadır.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">5. Kanuni Haklarınız</h2>
            <p>
              Kanun'un 11. maddesi uyarınca, Şirketimize başvurarak kişisel verilerinizin; işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmiş olması hâlinde bunların düzeltilmesini isteme ve silinmesini talep etme haklarına sahipsiniz.
            </p>
          </section>
        </div>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-6 border-t border-slate-800 text-center text-xs font-semibold">
        © 2026 OTOBÜSPLATFORMU · KVKK Aydınlatma Metni
      </footer>
    </div>
  );
}
