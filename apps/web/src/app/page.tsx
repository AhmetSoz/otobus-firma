'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { tripSearchSchema, TripSearch } from '@otobus/validators';
import { Button, Input } from '@otobus/ui';
import { ApiError, type City, type TripSummary } from '@otobus/api-client';
import { api } from '../lib/api';

function formatTrtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
}

export default function HomePage() {
  const [cities, setCities] = React.useState<City[]>([]);
  const [results, setResults] = React.useState<TripSummary[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    api
      .listCities()
      .then(setCities)
      .catch(() => setCities([]));
  }, []);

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

  const onSubmit = async (data: TripSearch) => {
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const trips = await api.searchTrips(data);
      setResults(trips);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Arama sırasında bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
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
          <div className="flex gap-2">
            <Button variant="outline" className="text-xs py-1.5 px-3">
              Giriş Yap
            </Button>
            <Button className="text-xs py-1.5 px-3">Üye Ol</Button>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        <section className="bg-gradient-to-br from-brand-900 via-brand-800 to-gray-900 py-16 px-4 relative overflow-hidden">
          <div className="max-w-4xl mx-auto relative z-10 text-center text-white mb-10">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
              Konforlu Yolculuk, <span className="text-brand-300">Güvenli Bilet</span>
            </h1>
            <p className="text-lg text-brand-100 max-w-xl mx-auto">
              Saniyeler içinde sefer ara, koltuğunu seç, güvenle bilet al.
            </p>
          </div>

          <div className="max-w-4xl mx-auto bg-white/95 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-white/20">
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
            >
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Nereden</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  {...register('from')}
                >
                  <option value="">Seçiniz</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.from && <span className="text-xs text-red-500">{errors.from.message}</span>}
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Nereye</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  {...register('to')}
                >
                  <option value="">Seçiniz</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.to && <span className="text-xs text-red-500">{errors.to.message}</span>}
              </div>
              <Input label="Tarih" type="date" {...register('date')} error={errors.date?.message} />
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
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-10 mt-auto px-6 flex items-center justify-center font-bold"
                >
                  {loading ? '...' : 'Ara'}
                </Button>
              </div>
            </form>
            {cities.length === 0 && (
              <p className="text-xs text-amber-600 mt-3">
                Şehirler yüklenemedi — API çalışıyor mu? (http://localhost:3001)
              </p>
            )}
          </div>
        </section>

        <section className="max-w-4xl mx-auto py-10 px-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-6">
              {error}
            </div>
          )}
          {results && results.length === 0 && (
            <p className="text-center text-gray-500 py-8">Bu kriterlere uygun sefer bulunamadı.</p>
          )}
          {results && results.length > 0 && (
            <>
              <h2 className="text-xl font-bold text-gray-900 mb-6">Uygun Seferler</h2>
              <div className="flex flex-col gap-4">
                {results.map((trip) => (
                  <div
                    key={trip.id}
                    className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row justify-between items-center gap-4"
                  >
                    <div className="flex flex-col gap-1 text-center md:text-left">
                      <span className="text-xs text-brand-600 font-semibold uppercase tracking-wider">
                        {trip.bus.busType.name}
                      </span>
                      <div className="flex items-center gap-2 justify-center md:justify-start">
                        <span className="text-lg font-bold text-gray-900">
                          {formatTrtTime(trip.departureAt)}
                        </span>
                        <span className="text-sm text-gray-400">
                          {trip.route.originCity.name} → {trip.route.destCity.name}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {trip.availableSeatsCount}/{trip.totalSeatsCount} koltuk boş
                      </span>
                    </div>
                    <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                      <div className="text-right">
                        <span className="text-xs text-gray-400 block">Kişi Başı</span>
                        <span className="text-2xl font-extrabold text-brand-600">
                          {trip.basePrice} ₺
                        </span>
                      </div>
                      <Link href={`/trips/${trip.id}`}>
                        <Button>Koltuk Seç</Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="bg-gray-900 text-gray-400 py-8 border-t border-gray-800">
        <div className="max-w-6xl mx-auto px-4 text-center text-xs text-gray-500">
          © 2026 OTOBÜSPLATFORMU · U-ETDS ve KVKK uyumlu · iyzico 3D Secure
        </div>
      </footer>
    </div>
  );
}
