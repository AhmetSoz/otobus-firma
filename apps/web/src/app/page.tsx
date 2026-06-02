'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { tripSearchSchema, TripSearch } from '@otobus/validators';
import { Button, CityAutocomplete, DatePicker } from '@otobus/ui';
import { ApiError, type City, type TripSummary } from '@otobus/api-client';
import { api } from '../lib/api';

function formatTrtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
}

// SSS Tip Tanımı
interface FaqItem {
  question: string;
  answer: string;
}

export default function HomePage() {
  const [cities, setCities] = React.useState<City[]>([]);
  const [results, setResults] = React.useState<TripSummary[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = React.useState<number | null>(null);

  // Filters State
  const [timeFilter, setTimeFilter] = React.useState<string[]>([]);
  const [typeFilter, setTypeFilter] = React.useState<string[]>([]);
  const [maxPrice, setMaxPrice] = React.useState<number | null>(null);

  const maxPriceLimit = React.useMemo(() => {
    if (!results || results.length === 0) return 2000;
    return Math.max(...results.map((r) => Number(r.basePrice)), 1000);
  }, [results]);

  React.useEffect(() => {
    if (results && results.length > 0) {
      setMaxPrice(maxPriceLimit);
    }
  }, [results, maxPriceLimit]);

  const filteredResults = React.useMemo(() => {
    if (!results) return null;
    return results.filter((trip) => {
      // 1. Time Filter
      if (timeFilter.length > 0) {
        const depDate = new Date(trip.departureAt);
        const trtHours = (depDate.getUTCHours() + 3) % 24;
        let period = '';
        if (trtHours >= 6 && trtHours < 12) period = 'morning';
        else if (trtHours >= 12 && trtHours < 18) period = 'afternoon';
        else period = 'evening';
        
        if (!timeFilter.includes(period)) return false;
      }
      
      // 2. Bus Type Filter
      if (typeFilter.length > 0) {
        const is2p1 = trip.bus.busType.name.toLowerCase().includes('2+1');
        const is2p2 = trip.bus.busType.name.toLowerCase().includes('2+2');
        const matchesType = typeFilter.some((filter) => {
          if (filter === 'L2P1' && is2p1) return true;
          if (filter === 'L2P2' && is2p2) return true;
          return false;
        });
        if (!matchesType) return false;
      }
      
      // 3. Price Filter
      if (maxPrice !== null) {
        if (Number(trip.basePrice) > maxPrice) return false;
      }
      
      return true;
    });
  }, [results, timeFilter, typeFilter, maxPrice]);

  React.useEffect(() => {
    api
      .listCities()
      .then(setCities)
      .catch(() => setCities([]));
  }, []);

  const {
    handleSubmit,
    control,
    setValue,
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

  const selectPopularRoute = (fromSlug: string, toSlug: string) => {
    setValue('from', fromSlug);
    setValue('to', toSlug);
    // Submit form automatically
    handleSubmit(onSubmit)();
  };

  const faqItems: FaqItem[] = [
    {
      question: 'Biletimi nasıl iptal edebilirim ve ücret iadesi alabilir miyim?',
      answer: 'Seyahatinizin kalkış saatine 6 saatten fazla süre kalmışsa biletinizi kesintisiz olarak iptal edebilir ve tam iade alabilirsiniz. Kalkış saatine 6 saat veya daha az kalmış seferlerin iptal ve iadesi yasal mevzuat gereği yapılamamaktadır.',
    },
    {
      question: 'Koltuk seçiminde cinsiyet kuralı nedir?',
      answer: 'Güvenli ve konforlu seyahat standartlarımız gereği, çiftli koltuklarda yan yana oturan yolcularımızın aynı cinsiyette olması gerekmektedir. Ancak aynı rezervasyon (hold) içinde yapılan çoklu koltuk alımlarında bu kısıtlama uygulanmaz.',
    },
    {
      question: 'Bagaj limitim nedir ve ekstra bagaj ücretli midir?',
      answer: 'Biletli her yolcumuzun bagaj bölümünde taşınmak üzere 2 adet ve toplamda en fazla 30 kg ağırlığında bagaj hakkı mevcuttur. Limit aşımı yapan veya özel taşıma gerektiren yükler için ek ücret uygulanabilir.',
    },
    {
      question: 'Evcil hayvanımla seyahat edebilir miyim?',
      answer: 'Aşı karneli evcil hayvanlarınız (kedi, köpek, kuş vb.), özel taşıma çantalarında olmak koşuluyla, yalnızca araçların bagaj bölümünde güvenli şekilde seyahat edebilirler. Yolcu kabininde rehber köpekler dışında evcil hayvan taşınamamaktadır.',
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      {/* SEO JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BusWebSite',
            'name': 'Otobüs Platformu',
            'url': 'http://localhost:3000',
            'description': 'Ali Osman Ulusoy standartlarında konforlu ve güvenli intercity otobüs bileti arama ve satın alma platformu.',
            'potentialAction': {
              '@type': 'SearchAction',
              'target': 'http://localhost:3000/?from={from}&to={to}&date={date}',
              'query-input': 'required name=from',
            },
          }),
        }}
      />

      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-md">
              O
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900">
              OTOBÜS<span className="text-indigo-600">PLATFORMU</span>
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/bilet-sorgula"
              className="text-sm font-semibold text-gray-600 hover:text-indigo-600 transition-colors"
            >
              Bilet Sorgula
            </Link>
            <div className="flex gap-2">
              <Button variant="outline" className="text-xs py-2 px-4 rounded-xl">
                Giriş Yap
              </Button>
              <Button className="text-xs py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700">
                Üye Ol
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {/* Hero Section with Beautiful Glassmorphism Search Panel */}
        <section className="bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-900 py-20 px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.15),transparent_50%)]" />
          <div className="max-w-4xl mx-auto relative z-10 text-center text-white mb-12">
            <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-wider border border-indigo-500/30">
              Premium Otobüs Seyahat Platformu
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mt-4 mb-4">
              Konforlu Yolculuk, <span className="text-indigo-400">Güvenli Bilet</span>
            </h1>
            <p className="text-lg text-slate-300 max-w-xl mx-auto font-medium">
              Saniyeler içinde sefer arayın, koltuğunuzu seçin ve güvenli ödemeyle biletinizi alın.
            </p>
          </div>

          <div className="max-w-4xl mx-auto bg-white/95 backdrop-blur-md p-6 md:p-8 rounded-3xl shadow-2xl border border-white/20">
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end"
            >
              <div>
                <Controller
                  name="from"
                  control={control}
                  render={({ field }) => (
                    <CityAutocomplete
                      label="Nereden"
                      cities={cities.map((c) => ({ id: c.slug, name: c.name, plateCode: c.plateCode }))}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.from?.message}
                      placeholder="Kalkış Şehri"
                    />
                  )}
                />
              </div>

              <div>
                <Controller
                  name="to"
                  control={control}
                  render={({ field }) => (
                    <CityAutocomplete
                      label="Nereye"
                      cities={cities.map((c) => ({ id: c.slug, name: c.name, plateCode: c.plateCode }))}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.to?.message}
                      placeholder="Varış Şehri"
                    />
                  )}
                />
              </div>

              <div>
                <Controller
                  name="date"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      label="Tarih"
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.date?.message}
                    />
                  )}
                />
              </div>

              <div className="w-full flex gap-3">
                <div className="flex-grow">
                  <label className="text-sm font-semibold text-gray-700 block mb-1.5 tracking-wide">Yolcu</label>
                  <Controller
                    name="passengers"
                    control={control}
                    render={({ field }) => (
                      <select
                        value={field.value}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-800 text-sm shadow-sm transition-all duration-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      >
                        {[1, 2, 3, 4].map((n) => (
                          <option key={n} value={n}>
                            {n} Yolcu
                          </option>
                        ))}
                      </select>
                    )}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-10 mt-auto px-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg transition-transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center min-w-[80px]"
                >
                  {loading ? (
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  ) : (
                    'Ara'
                  )}
                </Button>
              </div>
            </form>
            {cities.length === 0 && (
              <div className="flex items-center gap-2 text-xs text-amber-600 mt-4 bg-amber-50 p-2.5 rounded-xl border border-amber-100 font-medium">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>Şehir verileri yükleniyor... Lütfen API sunucusunun (Port 3001) açık olduğundan emin olun.</span>
              </div>
            )}
          </div>
        </section>

        {/* Results Section */}
        <section className="max-w-6xl mx-auto py-12 px-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3.5 rounded-xl text-sm mb-8 flex items-center gap-2 font-medium max-w-4xl mx-auto">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {results && results.length === 0 && (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 shadow-sm max-w-4xl mx-auto">
              <span className="text-4xl">🔍</span>
              <h3 className="text-lg font-bold text-gray-800 mt-4">Aradığınız Kriterlere Göre Sefer Bulunamadı</h3>
              <p className="text-sm text-gray-500 mt-2 max-w-sm mx-auto">Başka bir tarih veya güzergah seçerek tekrar arama yapabilirsiniz.</p>
            </div>
          )}

          {results && results.length > 0 && (
            <div className="animate-fade-in">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Bulunan Uygun Seferler</h2>
                <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                  {filteredResults?.length || 0} / {results.length} Sefer Listelendi
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Left Filter Sidebar */}
                <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm h-fit space-y-6">
                  <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                    <h3 className="font-bold text-slate-800 text-sm">Filtrele</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setTimeFilter([]);
                        setTypeFilter([]);
                        setMaxPrice(maxPriceLimit);
                      }}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      Temizle
                    </button>
                  </div>

                  {/* Departure time range checkboxes */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Kalkış Saati</h4>
                    <div className="flex flex-col gap-2.5">
                      {[
                        { id: 'morning', label: 'Sabah (06:00 - 12:00)' },
                        { id: 'afternoon', label: 'Öğle (12:00 - 18:00)' },
                        { id: 'evening', label: 'Akşam / Gece (18:00 - 06:00)' },
                      ].map((p) => (
                        <label key={p.id} className="flex items-center gap-2.5 text-xs font-semibold text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={timeFilter.includes(p.id)}
                            onChange={(e) => {
                              if (e.target.checked) setTimeFilter([...timeFilter, p.id]);
                              else setTimeFilter(timeFilter.filter((x) => x !== p.id));
                            }}
                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                          />
                          <span>{p.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Bus layout type checkboxes */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Otobüs Tipi</h4>
                    <div className="flex flex-col gap-2.5">
                      {[
                        { id: 'L2P1', label: '2+1 Konfor' },
                        { id: 'L2P2', label: '2+2 Standart' },
                      ].map((p) => (
                        <label key={p.id} className="flex items-center gap-2.5 text-xs font-semibold text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={typeFilter.includes(p.id)}
                            onChange={(e) => {
                              if (e.target.checked) setTypeFilter([...typeFilter, p.id]);
                              else setTypeFilter(typeFilter.filter((x) => x !== p.id));
                            }}
                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                          />
                          <span>{p.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Price slider */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Maksimum Fiyat</h4>
                    <div className="space-y-1">
                      <input
                        type="range"
                        min={Math.min(...results.map((r) => Number(r.basePrice)), 0)}
                        max={maxPriceLimit}
                        value={maxPrice ?? maxPriceLimit}
                        onChange={(e) => setMaxPrice(Number(e.target.value))}
                        className="w-full accent-indigo-600 h-1 bg-gray-200 rounded-lg cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] font-bold text-slate-400">
                        <span>{Math.min(...results.map((r) => Number(r.basePrice)))} ₺</span>
                        <span className="text-indigo-600 text-xs font-black">{maxPrice ?? maxPriceLimit} ₺</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Results list */}
                <div className="md:col-span-3 flex flex-col gap-4">
                  {filteredResults && filteredResults.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 shadow-sm w-full">
                      <span className="text-4xl">🔍</span>
                      <h3 className="text-lg font-bold text-gray-800 mt-4">Filtrelere Uygun Sefer Bulunamadı</h3>
                      <p className="text-sm text-gray-500 mt-2 max-w-sm mx-auto">
                        Filtrelerinizi temizleyerek veya değerleri değiştirerek tekrar deneyebilirsiniz.
                      </p>
                    </div>
                  ) : (
                    filteredResults &&
                    filteredResults.map((trip) => (
                      <div
                        key={trip.id}
                        className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all flex flex-col md:flex-row justify-between items-center gap-6"
                      >
                        <div className="flex flex-col gap-2 text-center md:text-left w-full md:w-auto">
                          <div className="flex items-center gap-2 justify-center md:justify-start">
                            <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wider border border-indigo-100">
                              {trip.bus.busType.name}
                            </span>
                            <span className="text-xs text-gray-400 font-medium">• {trip.bus.plate}</span>
                          </div>
                          <div className="flex items-center gap-3 justify-center md:justify-start">
                            <span className="text-2xl font-extrabold text-slate-800 tracking-tight">
                              {formatTrtTime(trip.departureAt)}
                            </span>
                            <div className="flex flex-col text-left">
                              <span className="text-sm font-semibold text-slate-700">
                                {trip.route.originCity.name} → {trip.route.destCity.name}
                              </span>
                              <span className="text-[11px] text-gray-400 font-medium">
                                Tahmini varış: {trip.arrivalEstimateAt ? formatTrtTime(trip.arrivalEstimateAt) : 'Belirtilmemiş'}
                              </span>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md w-fit mx-auto md:mx-0">
                            {trip.availableSeatsCount} koltuk boş
                          </span>
                        </div>

                        <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-gray-50">
                          <div className="text-right">
                            <span className="text-xs text-gray-400 font-semibold block">Kişi Başı</span>
                            <span className="text-3xl font-black text-indigo-600 tracking-tight">
                              {trip.basePrice} <span className="text-lg font-bold">₺</span>
                            </span>
                          </div>
                          <Link href={`/trips/${trip.id}`}>
                            <Button className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition-transform hover:-translate-y-0.5">
                              Koltuk Seç
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Popular Routes Section */}
        <section className="bg-slate-100/50 py-16 px-4 border-y border-gray-100">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-800 text-center mb-2">Popüler Otobüs Güzergahları</h2>
            <p className="text-slate-500 text-sm text-center mb-10 max-w-sm mx-auto font-medium">En çok tercih edilen hatlarımızla dilediğiniz şehre konforla seyahat edin.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { from: 'Trabzon', to: 'İstanbul', fromSlug: 'trabzon', toSlug: 'istanbul', price: '950' },
                { from: 'Trabzon', to: 'Ankara', fromSlug: 'trabzon', toSlug: 'ankara', price: '750' },
                { from: 'İstanbul', to: 'Trabzon', fromSlug: 'istanbul', toSlug: 'trabzon', price: '950' },
                { from: 'Ankara', to: 'Trabzon', fromSlug: 'ankara', toSlug: 'trabzon', price: '750' },
              ].map((route, idx) => (
                <button
                  key={idx}
                  onClick={() => selectPopularRoute(route.fromSlug, route.toSlug)}
                  className="bg-white border border-gray-100 hover:border-indigo-200 p-5 rounded-2xl shadow-sm text-left hover:shadow-md transition-all flex justify-between items-center group"
                >
                  <div>
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      {route.from} 
                      <svg className="w-4 h-4 text-indigo-500 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                      {route.to}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold block mt-1">Ali Osman Ulusoy Seferleri</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-semibold block">Fiyatlar</span>
                    <span className="text-lg font-black text-indigo-600">{route.price} ₺'den</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section (SSS Akordeon) */}
        <section className="max-w-3xl mx-auto py-16 px-4">
          <h2 className="text-2xl font-bold text-slate-800 text-center mb-2">Sıkça Sorulan Sorular</h2>
          <p className="text-slate-500 text-sm text-center mb-10 max-w-sm mx-auto font-medium">Bilet alımı, iptali ve diğer işlemleriniz için yardıma mı ihtiyacınız var?</p>
          
          <div className="space-y-4">
            {faqItems.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm transition-all duration-300">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full flex justify-between items-center p-5 text-left font-bold text-slate-800 hover:text-indigo-600 transition-colors"
                  >
                    <span>{item.question}</span>
                    <svg
                      className={`w-5 h-5 text-indigo-500 transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  <div
                    className={`transition-all duration-300 ease-in-out overflow-hidden ${
                      isOpen ? 'max-h-48 border-t border-gray-50' : 'max-h-0'
                    }`}
                  >
                    <p className="p-5 text-sm text-slate-500 leading-relaxed font-medium">
                      {item.answer}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 text-sm">
          <div>
            <h4 className="font-bold text-white text-base mb-3">Hakkımızda</h4>
            <p className="text-slate-400 leading-relaxed font-medium">
              Otobüs Platformu, intercity seyahatlerinizde Ali Osman Ulusoy standartlarında konforlu, güvenli ve hızlı biletleme altyapısı sunar.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white text-base mb-3">Yasal Sözleşmeler</h4>
            <div className="flex flex-col gap-2 font-medium">
              <Link href="/kvkk" className="hover:text-white transition-colors">KVKK Aydınlatma Metni</Link>
              <Link href="/mesafeli-satis" className="hover:text-white transition-colors">Mesafeli Satış Sözleşmesi</Link>
              <Link href="/gizlilik" className="hover:text-white transition-colors">Gizlilik ve Çerez Politikası</Link>
            </div>
          </div>
          <div>
            <h4 className="font-bold text-white text-base mb-3">İletişim & Yardım</h4>
            <p className="text-slate-400 leading-relaxed font-medium mb-2">7/24 Müşteri Destek Hattı</p>
            <span className="text-lg font-black text-indigo-400 block mb-2">0850 390 00 00</span>
            <p className="text-xs text-slate-500 font-medium">destek@otobusplatformu.com</p>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 text-center text-xs text-slate-600 border-t border-slate-800/80 pt-6 font-semibold">
          © 2026 OTOBÜSPLATFORMU · U-ETDS ve GİB e-Arşiv Uyumlu · iyzico 3D Secure Güvencesiyle
        </div>
      </footer>
    </div>
  );
}
