import { LegalPageLayout } from '../../components/LegalPageLayout';

export default function MesafeliSatisPage() {
  return (
    <LegalPageLayout title="Mesafeli Satış Sözleşmesi">
      <h1 className="text-2xl font-black text-slate-800 border-b border-slate-100 pb-3 mb-6">
        Mesafeli Bilet Satış Sözleşmesi
      </h1>

      <div className="space-y-6">
        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">1. Taraflar ve Sözleşmenin Konusu</h2>
          <p>
            İşbu sözleşme, web sitesi üzerinden otobüs bileti satın alan kullanıcı ("Alıcı") ile bilet satış altyapısını işleten Anadolu Seyahat ("Satıcı") arasındaki hak ve yükümlülükleri düzenler. Alıcı, satın alma işlemini tamamlayarak bu sözleşmenin şartlarını kabul etmiş sayılır.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">2. Bilet İptal, İade ve Değişiklik Koşulları</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>6 Saat Kuralı:</strong> Seyahat kalkış saatine <strong>6 saat veya daha fazla</strong> süre kalmışsa, Alıcı biletini sistem üzerinden veya müşteri hizmetleri aracılığıyla ücretsiz olarak iptal edebilir ve kesintisiz iade alabilir.
            </li>
            <li>
              Seyahat kalkış saatine <strong>6 saatten az</strong> süre kalmışsa hiçbir şekilde bilet iptali, ücret iadesi veya koltuk değişikliği yapılamamaktadır.
            </li>
            <li>Satın alınan biletlerin başkasına devredilmesi mümkün değildir. Bilet üzerindeki yolcu ismi ile seyahat edecek yolcunun kimlik bilgilerinin eşleşmesi zorunludur.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">3. Ödeme ve Fatura</h2>
          <p>
            Bilet ücretleri Alıcı tarafından kredi kartı veya banka kartı vasıtasıyla peşin olarak ödenir. Ödeme işlemleri güvenli 3D Secure altyapısıyla gerçekleştirilir. Bilet kesildiği an Alıcının belirtmiş olduğu fatura detaylarına uygun olarak e-Arşiv fatura oluşturulur ve e-posta adresine iletilir.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="font-extrabold text-slate-800 text-base">4. Sefer İptalleri ve Mücbir Sebepler</h2>
          <p>
            Hava muhalefeti, yol kapanması, teknik arızalar veya taşıyıcı firmanın operasyonel sebeplerle seferi iptal etmesi durumunda, bilet ücreti Alıcıya kesintisiz olarak iade edilir. Satıcı, sefer gecikmelerinden dolayı doğrudan veya dolaylı maddi zararlardan sorumlu tutulamaz.
          </p>
        </section>
      </div>
    </LegalPageLayout>
  );
}
