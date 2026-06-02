'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { tripSearchSchema, TripSearch } from '@otobus/validators';
import { Button, Input } from '@otobus/ui';

interface SearchResult {
  id: string;
  from: string;
  to: string;
  time: string;
  duration: string;
  type: string;
  price: number;
}

export default function HomePage() {
  const [searchResults, setSearchResults] = React.useState<SearchResult[] | null>(null);
  const [hasSearched, setHasSearched] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TripSearch>({
    resolver: zodResolver(tripSearchSchema),
    defaultValues: {
      from: '',
      to: '',
      date: new Date().toISOString().split('T')[0],
      passengers: 1,
    },
  });

  const onSubmit = (data: TripSearch) => {
    setHasSearched(true);
    // Mock seferler listesi - veritabanı bağlandığında dinamikleşecek
    setSearchResults([
      {
        id: '1',
        from: data.from,
        to: data.to,
        time: '09:00',
        duration: '6s',
        type: '2+1 VIP',
        price: 450,
      },
      {
        id: '2',
        from: data.from,
        to: data.to,
        time: '12:30',
        duration: '6s 15dk',
        type: '2+1 VIP',
        price: 480,
      },
      {
        id: '3',
        from: data.from,
        to: data.to,
        time: '15:00',
        duration: '6s 30dk',
        type: '2+2 Klasik',
        price: 420,
      },
    ]);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Navbar */}
      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-brand-500 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-md">
              O
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900">
              OTOBÜS<span className="text-brand-500">PLATFORMU</span>
            </span>
          </div>
          <nav className="hidden md:flex gap-6 text-sm font-medium text-gray-600">
            <a href="#" className="hover:text-brand-500 transition-colors">Seferler</a>
            <a href="#" className="hover:text-brand-500 transition-colors">Kurumsal</a>
            <a href="#" className="hover:text-brand-500 transition-colors">Yardım / SSS</a>
          </nav>
          <div className="flex gap-2">
            <Button variant="outline" className="text-xs py-1.5 px-3">Giriş Yap</Button>
            <Button className="text-xs py-1.5 px-3">Üye Ol</Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-grow">
        <section className="bg-gradient-to-br from-brand-900 via-brand-800 to-gray-900 py-16 px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(50,113,255,0.15),transparent)] pointer-events-none" />
          
          <div className="max-w-4xl mx-auto relative z-10 text-center text-white mb-10">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
              Konforlu Yolculuk, <span className="text-brand-300">Güvenli Bilet</span>
            </h1>
            <p className="text-lg text-brand-100 max-w-xl mx-auto">
              Ali Osman Ulusoy standartlarında konfor, üstün güvenlik ve iyzico güvencesiyle biletinizi saniyeler içinde alın.
            </p>
          </div>

          {/* Arama Kutusu */}
          <div className="max-w-4xl mx-auto bg-white/95 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/20">
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <Input
                label="Nereden"
                placeholder="İl veya ilçe arayın..."
                {...register('from')}
                error={errors.from?.message}
              />
              <Input
                label="Nereye"
                placeholder="İl veya ilçe arayın..."
                {...register('to')}
                error={errors.to?.message}
              />
              <Input
                label="Tarih"
                type="date"
                {...register('date')}
                error={errors.date?.message}
              />
              <div className="w-full flex gap-2">
                <div className="flex-grow">
                  <label className="text-sm font-medium text-gray-700 block mb-1">Yolcu</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                    {...register('passengers')}
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} Yolcu
                      </option>
                    ))}
                  </select>
                </div>
                <Button type="submit" className="h-10 mt-auto px-6 flex items-center justify-center font-bold">
                  Ara
                </Button>
              </div>
            </form>
          </div>
        </section>

        {/* Sefer Sonuçları */}
        {hasSearched && (
          <section className="max-w-4xl mx-auto py-10 px-4">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              Uygun Seferler Listeleniyor
            </h2>
            <div className="flex flex-col gap-4">
              {searchResults?.map((trip) => (
                <div
                  key={trip.id}
                  className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row justify-between items-center gap-4"
                >
                  <div className="flex flex-col gap-1 text-center md:text-left">
                    <span className="text-xs text-brand-600 font-semibold uppercase tracking-wider">
                      {trip.type}
                    </span>
                    <div className="flex items-center gap-2 justify-center md:justify-start">
                      <span className="text-lg font-bold text-gray-900">{trip.time}</span>
                      <span className="text-sm text-gray-400">({trip.duration})</span>
                    </div>
                    <span className="text-sm text-gray-500">
                      {trip.from} → {trip.to}
                    </span>
                  </div>

                  <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                    <div className="text-right">
                      <span className="text-xs text-gray-400 block">Kişi Başı</span>
                      <span className="text-2xl font-extrabold text-brand-600">{trip.price} ₺</span>
                    </div>
                    <Button>Koltuk Seç</Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10 border-t border-gray-800">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <span className="text-lg font-bold text-white tracking-tight">
              OTOBÜS<span className="text-brand-500">PLATFORMU</span>
            </span>
            <p className="text-sm mt-3 text-gray-500">
              © 2026 Tüm hakları saklıdır. U-ETDS ve KVKK uyumlu bilet platformu.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Güvenlik ve Ödeme</h4>
            <p className="text-xs text-gray-500">
              iyzico 3D Secure güvencesiyle kredi kartınızla taksitli ve güvenli alışveriş yapabilirsiniz. PCI-DSS uyumludur.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">İletişim</h4>
            <p className="text-xs text-gray-500">
              Destek: destek@otobusplatformu.local<br />
              Telefon: 0850 000 00 00
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
