import Link from 'next/link';

export default function MesafeliSatisPage() {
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
          <span className="text-sm font-bold text-gray-900">Mesafeli Satış Sözleşmesi</span>
        </div>
      </header>

      <main className="flex-grow max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 space-y-6 text-sm text-slate-600 leading-relaxed font-medium">
          <h1 className="text-2xl font-black text-slate-800 border-b border-gray-100 pb-3">Mesafeli Bilet Satış Sözleşmesi</h1>
          
          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">1. Taraflar ve Sözleşmenin Konusu</h2>
            <p>
              İşbu sözleşme, web sitesi üzerinden otobüs bileti satın alan kullanıcı ("Alıcı") ile bilet satış altyapısını işleten Otobüs Platformu ("Satıcı") arasındaki hak ve yükümlülükleri düzenler. Alıcı, satın alma işlemini tamamlayarak bu sözleşmenin şartlarını kabul etmiş sayılır.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">2. Bilet İptal, İade ve Değişiklik Koşulları</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>6 Saat Kuralı:</strong> Seyahat kalkış saatine <strong>6 saat veya daha fazla</strong> süre kalmışsa, Alıcı biletini sistem üzerinden veya müşteri hizmetleri aracılığıyla ücretsiz olarak iptal edebilir ve kesintisiz iade alabilir.
              </li>
              <li>
                Seyahat kalkış saatine <strong>6 saatten az</strong> süre kalmışsa hiçbir şekilde bilet iptali, ücret iadesi veya koltuk değişikliği yapılamamaktadır.
              </li>
              <li>Satın alınan biletlerin başkasına devredilmesi mümkün değildir. Bilet üzerindeki yolcu ismi ile seyahat edecek yolcunun kimlik bilgilerinin eşleşmesi zorunludur.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">3. Ödeme ve Fatura</h2>
            <p>
              Bilet ücretleri Alıcı tarafından kredi kartı veya banka kartı vasıtasıyla peşin olarak ödenir. Ödeme işlemleri güvenli 3D Secure altyapısıyla gerçekleştirilir. Bilet kesildiği an Alıcının belirtmiş olduğu fatura detaylarına uygun olarak e-Arşiv fatura oluşturulur ve e-posta adresine iletilir.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-slate-800 text-base">4. Sefer İptalleri ve Mücbir Sebepler</h2>
            <p>
              Hava muhalefeti, yol kapanması, teknik arızalar veya taşıyıcı firmanın operasyonel sebeplerle seferi iptal etmesi durumunda, bilet ücreti Alıcıya kesintisiz olarak iade edilir. Satıcı, sefer gecikmelerinden dolayı doğrudan veya dolaylı maddi zararlardan sorumlu tutulamaz.
            </p>
          </section>
        </div>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-6 border-t border-slate-800 text-center text-xs font-semibold">
        © 2026 OTOBÜSPLATFORMU · Mesafeli Satış Sözleşmesi
      </footer>
    </div>
  );
}
