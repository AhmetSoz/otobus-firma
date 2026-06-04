import { LegalPageLayout } from '../../components/LegalPageLayout';

export default function KvkkPage() {
  return (
    <LegalPageLayout title="KVKK Aydınlatma Metni">
      <h1 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3 mb-6">
        6698 Sayılı KVKK Kapsamında Aydınlatma Metni
      </h1>
      
      <div className="space-y-6">
        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">1. Veri Sorumlusu</h2>
          <p>
            Otobüs Seyahat ("Şirket") olarak, kişisel verilerinizin güvenliğine ve gizliliğine büyük önem vermekteyiz. 6698 sayılı Kişisel Verilerin Korunması Kanunu ("Kanun") uyarınca, veri sorumlusu sıfatıyla kişisel verilerinizi aşağıda açıklanan çerçevede işlemekteyiz.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">2. İşlenen Kişisel Verileriniz</h2>
          <p>
            Biletleme işlemleriniz kapsamında; adınız, soyadınız, T.C. kimlik numaranız, pasaport numaranız (yabancı yolcular için), cinsiyetiniz, cep telefonu numaranız ve e-posta adresiniz işlenmektedir. Ayrıca yasal zorunluluk kapsamında yolculuk detaylarınız (koltuk no, kalkış/varış noktası ve saati) U-ETDS bildirimleri için kaydedilmektedir.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">3. Kişisel Verilerin İşlenme Amaçları</h2>
          <p>Kişisel verileriniz aşağıdaki amaçlarla işlenmektedir:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Otobüs bileti rezervasyon ve satış işlemlerinin gerçekleştirilmesi,</li>
            <li>Seyahat esnasında kimlik doğrulamanın yapılması ve koltuk güvenliğinin sağlanması,</li>
            <li>Ulaştırma Bakanlığı U-ETDS sistemine mevzuat gereği yasal bildirimlerin yapılması,</li>
            <li>Ödeme işlemlerinin (güvenli ödeme altyapısı aracılığıyla) ve e-Arşiv faturalandırma süreçlerinin yürütülmesi,</li>
            <li>Herhangi bir sefer değişikliği veya iptalinde yolcu ile iletişim kurulması.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">4. Kişisel Verilerin Aktarıldığı Taraflar</h2>
          <p>
            İşlenen kişisel verileriniz, yasal yükümlülüklerin yerine getirilmesi amacıyla T.C. Ulaştırma ve Altyapı Bakanlığı (U-ETDS sistemi aracılığıyla), yetkili kamu kurum ve kuruluşları ile ödeme güvenliğinin sağlanması amacıyla yetkili ödeme kuruluşu ve e-Fatura entegratörümüz ile paylaşılmaktadır.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">5. Kanuni Haklarınız</h2>
          <p>
            Kanun'un 11. maddesi uyarınca, Şirketimize başvurarak kişisel verilerinizin; işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmiş olması hâlinde bunların düzeltilmesini isteme ve silinmesini talep etme haklarına sahipsiniz.
          </p>
        </section>
      </div>
    </LegalPageLayout>
  );
}
