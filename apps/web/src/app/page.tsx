'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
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

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};
const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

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

  const [timeFilter, setTimeFilter] = React.useState<string[]>([]);
  const [typeFilter, setTypeFilter] = React.useState<string[]>([]);
  const [maxPrice, setMaxPrice] = React.useState<number | null>(null);

  const maxPriceLimit = React.useMemo(() => {
    if (!results || results.length === 0) return 2000;
    return Math.max(...results.map((r) => Number(r.basePrice)), 1000);
  }, [results]);

  React.useEffect(() => {
    if (results && results.length > 0) setMaxPrice(maxPriceLimit);
  }, [results, maxPriceLimit]);

  const filteredResults = React.useMemo(() => {
    if (!results) return null;
    return results.filter((trip) => {
      if (timeFilter.length > 0) {
        const depDate = new Date(trip.departureAt);
        const trtHours = (depDate.getUTCHours() + 3) % 24;
        let period = '';
        if (trtHours >= 6 && trtHours < 12) period = 'morning';
        else if (trtHours >= 12 && trtHours < 18) period = 'afternoon';
        else period = 'evening';
        if (!timeFilter.includes(period)) return false;
      }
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
      if (maxPrice !== null && Number(trip.basePrice) > maxPrice) return false;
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
    handleSubmit(onSubmit)();
  };

  const faqItems: FaqItem[] = [
    {
      question: 'Biletimi nasıl iptal edebilirim ve ücret iadesi alabilir miyim?',
      answer:
        'Seyahatinizin kalkış saatine 6 saatten fazla süre kalmışsa biletinizi kesintisiz olarak iptal edebilir ve tam iade alabilirsiniz. Kalkış saatine 6 saat veya daha az kalmış seferlerin iptal ve iadesi yasal mevzuat gereği yapılamamaktadır.',
    },
    {
      question: 'Koltuk seçiminde cinsiyet kuralı nedir?',
      answer:
        'Güvenli ve konforlu seyahat standartlarımız gereği, çiftli koltuklarda yan yana oturan yolcularımızın aynı cinsiyette olması gerekmektedir. Ancak aynı rezervasyon içinde yapılan çoklu koltuk alımlarında bu kısıtlama uygulanmaz.',
    },
    {
      question: 'Bagaj limitim nedir ve ekstra bagaj ücretli midir?',
      answer:
        'Biletli her yolcumuzun bagaj bölümünde taşınmak üzere 2 adet ve toplamda en fazla 30 kg ağırlığında bagaj hakkı mevcuttur. Limit aşımı yapan veya özel taşıma gerektiren yükler için ek ücret uygulanabilir.',
    },
    {
      question: 'Evcil hayvanımla seyahat edebilir miyim?',
      answer:
        'Aşı karneli evcil hayvanlarınız, özel taşıma çantalarında olmak koşuluyla, yalnızca araçların bagaj bölümünde güvenli şekilde seyahat edebilirler. Yolcu kabininde rehber köpekler dışında evcil hayvan taşınamamaktadır.',
    },
  ];

  const trustBadges: { icon: React.ReactNode; title: string; desc: string }[] = [
    { icon: <IconShield />, title: 'Güvenli Ödeme', desc: '3D Secure korumalı' },
    { icon: <IconTicket />, title: 'Anında E-Bilet', desc: 'PDF + QR, saniyeler içinde' },
    { icon: <IconHeadset />, title: '7/24 Destek', desc: 'Her zaman yanınızdayız' },
    { icon: <IconRoad />, title: 'Köklü Hizmet', desc: 'Anadolu’nun güvenilir firması' },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Otobüs Platformu',
            url: 'http://localhost:3000',
            description:
              'Anadolu’nun köklü firmasından konforlu ve güvenli şehirlerarası otobüs bileti.',
            potentialAction: {
              '@type': 'SearchAction',
              target: 'http://localhost:3000/?from={from}&to={to}&date={date}',
              'query-input': 'required name=from',
            },
          }),
        }}
      />

      {/* Header */}
      <header className="bg-white/90 backdrop-blur border-b border-slate-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-10 h-10 bg-gradient-to-br from-brand-600 to-brand-700 rounded-xl flex items-center justify-center text-white shadow-md shadow-brand-600/20">
              <IconBusMark />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              ANADOLU<span className="text-brand-600">SEYAHAT</span>
            </span>
          </Link>
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/bilet-sorgula"
              className="text-sm font-semibold text-slate-600 hover:text-brand-600 transition-colors"
            >
              Bilet Sorgula
            </Link>
            <Button variant="outline" className="text-xs py-2 px-4 rounded-xl">
              Giriş Yap
            </Button>
            <Button className="text-xs py-2 px-4 rounded-xl">Üye Ol</Button>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {/* Hero — aydınlık & kurumsal + geleneksel Anadolu dokunuşu */}
        <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 via-white to-white px-4 pt-14 pb-8">
          <div className="absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(11,95,255,0.10),transparent_60%)] pointer-events-none" />

          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="max-w-3xl mx-auto relative z-10 text-center mb-8"
          >
            <motion.span
              variants={fadeUp}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 text-orange-700 text-xs font-bold uppercase tracking-wider border border-orange-100"
            >
              <IconRoad className="w-3.5 h-3.5" />
              Anadolu’nun Köklü Otobüs Firması
            </motion.span>
            <motion.h1
              variants={fadeUp}
              className="text-4xl md:text-5xl font-extrabold tracking-tight mt-5 mb-4 text-slate-900 leading-[1.1]"
            >
              Memleket Yolu,
              <br className="hidden sm:block" /> <span className="text-brand-600">Güvenli Bilet</span>
            </motion.h1>
            <motion.p variants={fadeUp} className="text-lg text-slate-500 max-w-xl mx-auto font-medium">
              Yıllara dayanan tecrübeyle; sefer arayın, koltuğunuzu seçin, güvenle yolculayın.
            </motion.p>
          </motion.div>

          {/* Otobüs illüstrasyonu */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut', delay: 0.1 }}
            className="max-w-2xl mx-auto relative z-10 mb-6"
          >
            <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
              <BusIllustration />
            </motion.div>
          </motion.div>

          {/* Arama paneli */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut', delay: 0.2 }}
            className="max-w-4xl mx-auto bg-white p-6 md:p-7 rounded-3xl shadow-xl shadow-slate-200/70 ring-1 ring-slate-100 relative z-10"
          >
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-4 gap-5 items-end">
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
                    placeholder="Kalkış şehri"
                  />
                )}
              />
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
                    placeholder="Varış şehri"
                  />
                )}
              />
              <Controller
                name="date"
                control={control}
                render={({ field }) => (
                  <DatePicker label="Tarih" value={field.value} onChange={field.onChange} error={errors.date?.message} />
                )}
              />
              <div className="w-full flex gap-3">
                <div className="flex-grow">
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">Yolcu</label>
                  <Controller
                    name="passengers"
                    control={control}
                    render={({ field }) => (
                      <select
                        value={field.value}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm shadow-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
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
                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="mt-auto">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="h-[42px] px-8 rounded-xl font-bold text-sm shadow-lg shadow-brand-600/20 flex items-center justify-center min-w-[88px]"
                  >
                    {loading ? (
                      <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      'Sefer Ara'
                    )}
                  </Button>
                </motion.div>
              </div>
            </form>
            {cities.length === 0 && (
              <div className="flex items-center gap-2 text-xs text-amber-700 mt-4 bg-amber-50 p-2.5 rounded-xl border border-amber-100 font-medium">
                <IconAlert className="w-4 h-4 flex-shrink-0" />
                <span>Şehir verileri yükleniyor — API sunucusunun (Port 3001) açık olduğundan emin olun.</span>
              </div>
            )}
          </motion.div>

          {/* Güven rozetleri */}
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 relative z-10"
          >
            {trustBadges.map((b) => (
              <motion.div
                key={b.title}
                variants={fadeUp}
                className="flex items-center gap-3 bg-white rounded-2xl p-3.5 ring-1 ring-slate-100 shadow-sm"
              >
                <span className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center flex-shrink-0">
                  {b.icon}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-800 leading-tight">{b.title}</p>
                  <p className="text-xs text-slate-500 font-medium">{b.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* Anadolu kilim motifi şeridi */}
        <KilimBand />

        {/* Sonuçlar */}
        <section className="max-w-6xl mx-auto py-12 px-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3.5 rounded-xl text-sm mb-8 flex items-center gap-2.5 font-medium max-w-4xl mx-auto">
              <IconAlert className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {results && results.length === 0 && (
            <div className="text-center py-16 bg-white rounded-3xl ring-1 ring-slate-100 shadow-sm max-w-4xl mx-auto">
              <IconSearch className="w-12 h-12 mx-auto text-slate-300" />
              <h3 className="text-lg font-bold text-slate-800 mt-4">Aradığınız kriterlere uygun sefer bulunamadı</h3>
              <p className="text-sm text-slate-500 mt-2">Başka bir tarih veya güzergah deneyin.</p>
            </div>
          )}

          {results && results.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">Bulunan Seferler</h2>
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                  {filteredResults?.length || 0} / {results.length} sefer
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Filtre paneli */}
                <div className="bg-white rounded-3xl ring-1 ring-slate-100 p-6 shadow-sm h-fit space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                    <h3 className="font-bold text-slate-800 text-sm">Filtrele</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setTimeFilter([]);
                        setTypeFilter([]);
                        setMaxPrice(maxPriceLimit);
                      }}
                      className="text-xs font-bold text-brand-600 hover:text-brand-800 transition-colors"
                    >
                      Temizle
                    </button>
                  </div>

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
                            className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4 h-4"
                          />
                          <span>{p.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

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
                            className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4 h-4"
                          />
                          <span>{p.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Maksimum Fiyat</h4>
                    <input
                      type="range"
                      min={Math.min(...results.map((r) => Number(r.basePrice)), 0)}
                      max={maxPriceLimit}
                      value={maxPrice ?? maxPriceLimit}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="w-full accent-brand-600 h-1 bg-slate-200 rounded-lg cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] font-bold text-slate-400">
                      <span>{Math.min(...results.map((r) => Number(r.basePrice)))} ₺</span>
                      <span className="text-brand-600 text-xs font-black">{maxPrice ?? maxPriceLimit} ₺</span>
                    </div>
                  </div>
                </div>

                {/* Sonuç listesi */}
                <div className="md:col-span-3 flex flex-col gap-4">
                  {filteredResults && filteredResults.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-3xl ring-1 ring-slate-100 shadow-sm w-full">
                      <IconSearch className="w-12 h-12 mx-auto text-slate-300" />
                      <h3 className="text-lg font-bold text-slate-800 mt-4">Filtrelere uygun sefer yok</h3>
                      <p className="text-sm text-slate-500 mt-2">Filtreleri temizleyip tekrar deneyin.</p>
                    </div>
                  ) : (
                    filteredResults &&
                    filteredResults.map((trip, i) => (
                      <motion.div
                        key={trip.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: Math.min(i * 0.05, 0.4) }}
                        whileHover={{ y: -3 }}
                        className="bg-white ring-1 ring-slate-100 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:ring-brand-100 transition-shadow flex flex-col md:flex-row justify-between items-center gap-6"
                      >
                        <div className="flex flex-col gap-2 text-center md:text-left w-full md:w-auto">
                          <div className="flex items-center gap-2 justify-center md:justify-start">
                            <span className="px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-700 text-[10px] font-bold uppercase tracking-wider border border-brand-100">
                              {trip.bus.busType.name}
                            </span>
                            <span className="text-xs text-slate-400 font-medium">• {trip.bus.plate}</span>
                          </div>
                          <div className="flex items-center gap-3 justify-center md:justify-start">
                            <span className="text-2xl font-extrabold text-slate-800 tracking-tight">
                              {formatTrtTime(trip.departureAt)}
                            </span>
                            <div className="flex flex-col text-left">
                              <span className="text-sm font-semibold text-slate-700">
                                {trip.route.originCity.name} → {trip.route.destCity.name}
                              </span>
                              <span className="text-[11px] text-slate-400 font-medium">
                                Tahmini varış: {trip.arrivalEstimateAt ? formatTrtTime(trip.arrivalEstimateAt) : '—'}
                              </span>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md w-fit mx-auto md:mx-0">
                            {trip.availableSeatsCount} koltuk boş
                          </span>
                        </div>

                        <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-50">
                          <div className="text-right">
                            <span className="text-xs text-slate-400 font-semibold block">Kişi başı</span>
                            <span className="text-3xl font-black text-brand-600 tracking-tight">
                              {trip.basePrice} <span className="text-lg font-bold">₺</span>
                            </span>
                          </div>
                          <Link href={`/trips/${trip.id}`}>
                            <Button className="px-6 py-2.5 rounded-xl font-bold text-sm shadow-md">Koltuk Seç</Button>
                          </Link>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Popüler hatlar */}
        <section className="bg-slate-50 py-16 px-4 border-y border-slate-100">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-center mb-10"
            >
              <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Popüler Güzergahlar</h2>
              <p className="text-slate-500 text-sm max-w-sm mx-auto font-medium">
                Anadolu’nun dört bir yanına düzenli ve konforlu seferler.
              </p>
            </motion.div>

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {[
                { from: 'Trabzon', to: 'İstanbul', fromSlug: 'trabzon', toSlug: 'istanbul', price: '950' },
                { from: 'Trabzon', to: 'Ankara', fromSlug: 'trabzon', toSlug: 'ankara', price: '750' },
                { from: 'İstanbul', to: 'Trabzon', fromSlug: 'istanbul', toSlug: 'trabzon', price: '950' },
                { from: 'Ankara', to: 'Trabzon', fromSlug: 'ankara', toSlug: 'trabzon', price: '750' },
              ].map((route, idx) => (
                <motion.button
                  key={idx}
                  variants={fadeUp}
                  whileHover={{ y: -3 }}
                  onClick={() => selectPopularRoute(route.fromSlug, route.toSlug)}
                  className="bg-white ring-1 ring-slate-100 hover:ring-brand-200 p-5 rounded-2xl shadow-sm text-left hover:shadow-md transition-all flex justify-between items-center group"
                >
                  <div>
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      {route.from}
                      <svg className="w-4 h-4 text-brand-500 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                      {route.to}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold block mt-1">Günlük seferler</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-semibold block">Fiyatlar</span>
                    <span className="text-lg font-black text-brand-600">{route.price} ₺’den</span>
                  </div>
                </motion.button>
              ))}
            </motion.div>
          </div>
        </section>

        {/* SSS */}
        <section className="max-w-3xl mx-auto py-16 px-4">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Sıkça Sorulan Sorular</h2>
            <p className="text-slate-500 text-sm font-medium">Aklınıza takılanlar için hızlı yanıtlar.</p>
          </div>

          <div className="space-y-3">
            {faqItems.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx} className="bg-white ring-1 ring-slate-100 rounded-2xl overflow-hidden shadow-sm">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full flex justify-between items-center p-5 text-left font-bold text-slate-800 hover:text-brand-600 transition-colors"
                  >
                    <span>{item.question}</span>
                    <motion.svg
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.25 }}
                      className="w-5 h-5 text-brand-500 flex-shrink-0 ml-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                    </motion.svg>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: 'easeInOut' }}
                        className="overflow-hidden border-t border-slate-50"
                      >
                        <p className="p-5 text-sm text-slate-500 leading-relaxed font-medium">{item.answer}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <KilimBand />
      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 text-sm">
          <div>
            <span className="text-lg font-extrabold text-white">
              ANADOLU<span className="text-brand-400">SEYAHAT</span>
            </span>
            <p className="text-slate-400 leading-relaxed font-medium mt-3">
              Anadolu’nun köklü firması; şehirlerarası seyahatlerinizde konforlu, güvenli ve sıcak bir
              yolculuk.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white text-base mb-3">Yasal</h4>
            <div className="flex flex-col gap-2 font-medium">
              <Link href="/kvkk" className="hover:text-white transition-colors">KVKK Aydınlatma Metni</Link>
              <Link href="/mesafeli-satis" className="hover:text-white transition-colors">Mesafeli Satış Sözleşmesi</Link>
              <Link href="/gizlilik" className="hover:text-white transition-colors">Gizlilik ve Çerez Politikası</Link>
            </div>
          </div>
          <div>
            <h4 className="font-bold text-white text-base mb-3">İletişim</h4>
            <p className="text-slate-400 font-medium mb-2">7/24 Müşteri Destek</p>
            <span className="text-lg font-black text-brand-400 block mb-2">0850 390 00 00</span>
            <p className="text-xs text-slate-500 font-medium">destek@anadoluseyahat.com</p>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 text-center text-xs text-slate-600 border-t border-slate-800 pt-6 font-semibold">
          © 2026 ANADOLUSEYAHAT · U-ETDS ve KVKK uyumlu · Güvenli ödeme
        </div>
      </footer>
    </div>
  );
}

/* ───────────── Görsel bileşenler (SVG — emoji yok) ───────────── */

function BusIllustration() {
  return (
    <svg viewBox="0 0 460 170" className="w-full h-auto" role="img" aria-label="Otobüs illüstrasyonu">
      {/* yol gölgesi */}
      <ellipse cx="230" cy="150" rx="200" ry="10" fill="#0f172a" opacity="0.06" />
      {/* gövde */}
      <rect x="24" y="28" width="412" height="96" rx="20" fill="#ffffff" stroke="#0B5FFF" strokeWidth="3.5" />
      {/* ön cam */}
      <path d="M40 44 q0-16 18-16 h26 v44 h-44 q-2 0 -2-2 z" fill="#dbeafe" />
      {/* kapı */}
      <rect x="92" y="48" width="16" height="60" rx="3" fill="#bfdbfe" stroke="#93c5fd" />
      {/* pencereler */}
      <g fill="#cfe2ff">
        {[124, 168, 212, 256, 300, 344, 388].map((x) => (
          <rect key={x} x={x} y="46" width="34" height="28" rx="6" />
        ))}
      </g>
      {/* sıcak kiremit aksan şeridi (gelenek) */}
      <rect x="24" y="98" width="412" height="9" fill="#c2410c" />
      <rect x="24" y="107" width="412" height="3" fill="#9a3412" opacity="0.7" />
      {/* far */}
      <circle cx="430" cy="92" r="4" fill="#f59e0b" />
      {/* tekerlekler */}
      <g>
        <circle cx="120" cy="126" r="20" fill="#1e293b" />
        <circle cx="120" cy="126" r="8" fill="#cbd5e1" />
        <circle cx="340" cy="126" r="20" fill="#1e293b" />
        <circle cx="340" cy="126" r="8" fill="#cbd5e1" />
      </g>
      {/* yazı */}
      <text x="235" y="68" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0B5FFF" letterSpacing="1">
        ANADOLU SEYAHAT
      </text>
    </svg>
  );
}

function KilimBand() {
  // Anadolu kilim motifi — tekrarlayan baklava/çengel deseni
  return (
    <div className="w-full h-6 overflow-hidden" aria-hidden="true">
      <svg width="100%" height="24" preserveAspectRatio="xMidYMid">
        <defs>
          <pattern id="kilim" width="48" height="24" patternUnits="userSpaceOnUse">
            <path d="M0 12 L12 2 L24 12 L12 22 Z" fill="none" stroke="#c2410c" strokeWidth="1.6" />
            <path d="M24 12 L36 2 L48 12 L36 22 Z" fill="#c2410c" opacity="0.22" />
            <path d="M12 12 h0.5 M36 12 h0.5" stroke="#9a3412" strokeWidth="2" />
          </pattern>
        </defs>
        <rect width="100%" height="24" fill="url(#kilim)" opacity="0.85" />
      </svg>
    </div>
  );
}

function IconBusMark() {
  return (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="5" width="18" height="12" rx="3" />
      <path d="M3 11h18" strokeWidth="1.6" />
      <circle cx="7.5" cy="18.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="18.5" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
function IconShield({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
      <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconTicket({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 7h16a0 0 0 010 0v3a2 2 0 000 4v3a0 0 0 010 0H4a0 0 0 010 0v-3a2 2 0 000-4V7z" />
      <path d="M14 7v10" strokeDasharray="2 2" />
    </svg>
  );
}
function IconHeadset({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 13v-1a8 8 0 1116 0v1" />
      <rect x="3" y="13" width="4" height="6" rx="1.5" />
      <rect x="17" y="13" width="4" height="6" rx="1.5" />
      <path d="M21 19a3 3 0 01-3 3h-3" strokeLinecap="round" />
    </svg>
  );
}
function IconRoad({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M7 3L4 21M17 3l3 18" strokeLinecap="round" />
      <path d="M12 4v3M12 11v3M12 18v2" strokeLinecap="round" />
    </svg>
  );
}
function IconAlert({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3l9 16H3L12 3z" strokeLinejoin="round" />
      <path d="M12 10v4M12 17h.01" strokeLinecap="round" />
    </svg>
  );
}
function IconSearch({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" strokeLinecap="round" />
    </svg>
  );
}
