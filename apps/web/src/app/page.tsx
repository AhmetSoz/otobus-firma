'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Ticket,
  Headphones,
  Award,
  Search,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Wifi,
  MapPin,
  Star,
} from 'lucide-react';
import { tripSearchSchema, TripSearch } from '@otobus/validators';
import { Button, CityAutocomplete, DatePicker } from '@otobus/ui';
import { ApiError, type City, type TripSummary } from '@otobus/api-client';
import { api } from '../lib/api';
import { IMAGES } from '../lib/images';
import { fadeUp, stagger, viewportOnce } from '../lib/motion';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { KilimDivider } from '../components/KilimDivider';

function formatTrtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
}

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

  const resultsRef = React.useRef<HTMLDivElement>(null);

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
    defaultValues: { from: '', to: '', date: new Date().toISOString().split('T')[0], passengers: 1 },
  });

  const onSubmit = async (data: TripSearch) => {
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const trips = await api.searchTrips(data);
      setResults(trips);
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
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
        'Kalkış saatine 6 saatten fazla süre kalmışsa biletinizi kesintisiz iptal edip tam iade alabilirsiniz. 6 saat veya daha az kalan seferlerde iptal/iade yasal mevzuat gereği yapılamaz.',
    },
    {
      question: 'Koltuk seçiminde cinsiyet kuralı nedir?',
      answer:
        'Çiftli koltuklarda yan yana oturan yolcuların aynı cinsiyette olması gerekir. Aynı rezervasyon içinde alınan çoklu koltuklarda bu kısıtlama uygulanmaz.',
    },
    {
      question: 'Bagaj hakkım nedir?',
      answer:
        'Her yolcumuzun bagaj bölümünde toplam 30 kg’a kadar 2 parça bagaj hakkı vardır. Fazlası için ek ücret uygulanabilir.',
    },
    {
      question: 'Otobüslerde hangi ikramlar var?',
      answer:
        'Araçlarımızda ücretsiz Wi-Fi, USB şarj, koltuk arkası ekran ve sıcak/soğuk ikram standart olarak sunulur.',
    },
  ];

  const trustBadges = [
    { icon: ShieldCheck, title: 'Güvenli Ödeme', desc: '3D Secure korumalı' },
    { icon: Ticket, title: 'Anında E-Bilet', desc: 'PDF + QR, saniyeler içinde' },
    { icon: Headphones, title: '7/24 Destek', desc: 'Her zaman yanınızdayız' },
    { icon: Award, title: 'Köklü Tecrübe', desc: 'Anadolu’nun güvenilir firması' },
  ];

  const features = [
    { icon: Wifi, title: 'Tam Donanımlı Konfor', desc: 'Ücretsiz Wi-Fi, USB şarj, koltuk ekranı ve ikram her seferde.' },
    { icon: ShieldCheck, title: 'Güvenli Yolculuk', desc: 'Deneyimli kaptanlar, bakımlı araçlar ve cinsiyet kurallı koltuk düzeni.' },
    { icon: MapPin, title: 'Yaygın Sefer Ağı', desc: 'Anadolu’nun dört bir yanına düzenli ve dakik seferler.' },
    { icon: Award, title: 'Yıllara Dayanan Güven', desc: 'Köklü hizmet anlayışı ve binlerce memnun yolcu.' },
  ];

  const testimonials = [
    { name: 'Mehmet A.', city: 'Trabzon', text: 'Yıllardır bu firmayla seyahat ediyorum, koltuklar çok rahat ve seferler hep dakik.' },
    { name: 'Ayşe K.', city: 'Ankara', text: 'Bileti telefondan saniyeler içinde aldım, koltuk seçimi çok kolaydı. Teşekkürler.' },
    { name: 'Hasan Y.', city: 'İstanbul', text: 'İkramlar ve personelin ilgisi gerçekten güzeldi. Gönül rahatlığıyla tavsiye ederim.' },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Anadolu Seyahat',
            url: 'http://localhost:3000',
            description: 'Anadolu’nun köklü firmasından konforlu ve güvenli şehirlerarası otobüs bileti.',
          }),
        }}
      />

      <SiteHeader />

      <main className="flex-grow">
        {/* HERO — gerçek görselli */}
        <section className="relative">
          <div className="relative min-h-[600px] flex items-center">
            <Image
              src={IMAGES.hero}
              alt="Anadolu yollarında konforlu otobüs yolculuğu"
              fill
              priority
              className="object-cover"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-slate-900/70 to-brand-900/60" />

            <div className="relative z-10 max-w-6xl mx-auto px-4 w-full py-16">
              <motion.div variants={stagger} initial="hidden" animate="show" className="max-w-2xl">
                <motion.span
                  variants={fadeUp}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-white text-xs font-bold uppercase tracking-wider border border-white/20 backdrop-blur"
                >
                  <Award className="w-3.5 h-3.5 text-kiremit-300" />
                  Anadolu’nun Köklü Otobüs Firması
                </motion.span>
                <motion.h1
                  variants={fadeUp}
                  className="font-display text-4xl md:text-6xl font-extrabold tracking-tight text-white mt-5 leading-[1.05]"
                >
                  Memleket Yolu,
                  <br />
                  <span className="text-brand-300">Güvenli Bilet</span>
                </motion.h1>
                <motion.p variants={fadeUp} className="text-lg text-slate-200 mt-5 max-w-xl font-medium">
                  Yıllara dayanan tecrübeyle; sefer arayın, koltuğunuzu seçin ve güvenle yolculayın.
                </motion.p>
              </motion.div>

              {/* Arama paneli */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: 'easeOut', delay: 0.25 }}
                className="mt-10 bg-white rounded-3xl shadow-card ring-1 ring-black/5 p-6 md:p-7 max-w-5xl"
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
                        className="h-[42px] px-7 rounded-xl font-bold text-sm shadow-lg shadow-brand-600/25 flex items-center justify-center gap-2 min-w-[120px]"
                      >
                        {loading ? (
                          <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                        ) : (
                          <>
                            <Search className="w-4 h-4" /> Sefer Ara
                          </>
                        )}
                      </Button>
                    </motion.div>
                  </div>
                </form>
                {cities.length === 0 && (
                  <div className="flex items-center gap-2 text-xs text-amber-700 mt-4 bg-amber-50 p-2.5 rounded-xl border border-amber-100 font-medium">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>Şehir verileri yükleniyor — API sunucusunun (Port 3001) açık olduğundan emin olun.</span>
                  </div>
                )}
              </motion.div>
            </div>
          </div>

          {/* Güven şeridi */}
          <div className="bg-white border-b border-slate-100">
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="show"
              viewport={viewportOnce}
              className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-4"
            >
              {trustBadges.map((b) => (
                <motion.div key={b.title} variants={fadeUp} className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center flex-shrink-0">
                    <b.icon className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-800 leading-tight">{b.title}</p>
                    <p className="text-xs text-slate-500 font-medium">{b.desc}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* SONUÇLAR */}
        <div ref={resultsRef}>
          {(results || error) && (
            <section className="max-w-6xl mx-auto py-12 px-4 scroll-mt-20">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3.5 rounded-xl text-sm mb-8 flex items-center gap-2.5 font-medium max-w-4xl mx-auto">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {results && results.length === 0 && (
                <div className="text-center py-16 bg-white rounded-3xl ring-1 ring-slate-100 shadow-soft max-w-4xl mx-auto">
                  <Search className="w-12 h-12 mx-auto text-slate-300" />
                  <h3 className="text-lg font-bold text-slate-800 mt-4">Aradığınız kriterlere uygun sefer bulunamadı</h3>
                  <p className="text-sm text-slate-500 mt-2">Başka bir tarih veya güzergah deneyin.</p>
                </div>
              )}

              {results && results.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-display text-2xl font-extrabold text-slate-900">Bulunan Seferler</h2>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                      {filteredResults?.length || 0} / {results.length} sefer
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Filtreler */}
                    <div className="bg-white rounded-3xl ring-1 ring-slate-100 p-6 shadow-soft h-fit space-y-6">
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
                        {[
                          { id: 'morning', label: 'Sabah (06-12)' },
                          { id: 'afternoon', label: 'Öğle (12-18)' },
                          { id: 'evening', label: 'Akşam / Gece (18-06)' },
                        ].map((p) => (
                          <label key={p.id} className="flex items-center gap-2.5 text-xs font-semibold text-slate-600 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={timeFilter.includes(p.id)}
                              onChange={(e) =>
                                setTimeFilter(e.target.checked ? [...timeFilter, p.id] : timeFilter.filter((x) => x !== p.id))
                              }
                              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4 h-4"
                            />
                            <span>{p.label}</span>
                          </label>
                        ))}
                      </div>
                      <div className="space-y-3">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Otobüs Tipi</h4>
                        {[
                          { id: 'L2P1', label: '2+1 Konfor' },
                          { id: 'L2P2', label: '2+2 Standart' },
                        ].map((p) => (
                          <label key={p.id} className="flex items-center gap-2.5 text-xs font-semibold text-slate-600 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={typeFilter.includes(p.id)}
                              onChange={(e) =>
                                setTypeFilter(e.target.checked ? [...typeFilter, p.id] : typeFilter.filter((x) => x !== p.id))
                              }
                              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4 h-4"
                            />
                            <span>{p.label}</span>
                          </label>
                        ))}
                      </div>
                      <div className="space-y-2">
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

                    {/* Liste */}
                    <div className="md:col-span-3 flex flex-col gap-4">
                      {filteredResults && filteredResults.length === 0 ? (
                        <div className="text-center py-16 bg-white rounded-3xl ring-1 ring-slate-100 shadow-soft w-full">
                          <Search className="w-12 h-12 mx-auto text-slate-300" />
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
                            className="bg-white ring-1 ring-slate-100 rounded-2xl p-6 shadow-soft hover:shadow-card hover:ring-brand-100 transition-shadow flex flex-col md:flex-row justify-between items-center gap-6"
                          >
                            <div className="flex flex-col gap-2 text-center md:text-left w-full md:w-auto">
                              <div className="flex items-center gap-2 justify-center md:justify-start">
                                <span className="px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-700 text-[10px] font-bold uppercase tracking-wider border border-brand-100">
                                  {trip.bus.busType.name}
                                </span>
                                <span className="text-xs text-slate-400 font-medium">• {trip.bus.plate}</span>
                              </div>
                              <div className="flex items-center gap-3 justify-center md:justify-start">
                                <span className="font-display text-2xl font-extrabold text-slate-800 tracking-tight">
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
                                <span className="font-display text-3xl font-black text-brand-600 tracking-tight">
                                  {trip.basePrice} <span className="text-lg font-bold">₺</span>
                                </span>
                              </div>
                              <Link href={`/trips/${trip.id}`}>
                                <Button className="px-6 py-2.5 rounded-xl font-bold text-sm shadow-md flex items-center gap-1.5">
                                  Koltuk Seç <ArrowRight className="w-4 h-4" />
                                </Button>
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
          )}
        </div>

        {/* POPÜLER DESTİNASYONLAR — gerçek görselli kartlar */}
        <section className="max-w-6xl mx-auto py-16 px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <h2 className="font-display text-3xl font-extrabold text-slate-900 mb-2">Popüler Destinasyonlar</h2>
            <p className="text-slate-500 font-medium">Anadolu’nun gözde şehirlerine konforlu seferler.</p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="grid grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {IMAGES.destinations.map((d) => (
              <motion.button
                key={d.slug}
                variants={fadeUp}
                whileHover={{ y: -4 }}
                onClick={() => selectPopularRoute('istanbul', d.slug === 'istanbul' ? 'ankara' : d.slug)}
                className="group relative rounded-3xl overflow-hidden ring-1 ring-slate-200 shadow-soft aspect-[4/5] text-left"
              >
                <Image
                  src={d.img}
                  alt={`${d.name} otobüs seferleri`}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <p className="text-white font-display font-extrabold text-lg">{d.name}</p>
                  <span className="inline-flex items-center gap-1 text-brand-200 text-xs font-semibold mt-0.5">
                    Seferleri gör <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>
        </section>

        <KilimDivider />

        {/* NEDEN BİZ */}
        <section className="bg-slate-50 py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.5 }}
              className="text-center mb-12"
            >
              <h2 className="font-display text-3xl font-extrabold text-slate-900 mb-2">Neden Anadolu Seyahat?</h2>
              <p className="text-slate-500 font-medium max-w-lg mx-auto">
                Yıllara dayanan tecrübeyi modern teknolojiyle buluşturuyoruz.
              </p>
            </motion.div>
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="show"
              viewport={viewportOnce}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
            >
              {features.map((f) => (
                <motion.div
                  key={f.title}
                  variants={fadeUp}
                  className="bg-white rounded-2xl p-6 ring-1 ring-slate-100 shadow-soft"
                >
                  <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-700 text-white flex items-center justify-center shadow-soft">
                    <f.icon className="w-6 h-6" />
                  </span>
                  <h3 className="font-bold text-slate-800 mt-4 mb-1.5">{f.title}</h3>
                  <p className="text-sm text-slate-500 font-medium leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* YORUMLAR */}
        <section className="max-w-6xl mx-auto py-16 px-4">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.5 }}
            className="font-display text-3xl font-extrabold text-slate-900 text-center mb-10"
          >
            Yolcularımız Ne Diyor?
          </motion.h2>
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="grid grid-cols-1 md:grid-cols-3 gap-5"
          >
            {testimonials.map((t) => (
              <motion.div key={t.name} variants={fadeUp} className="bg-white rounded-2xl p-6 ring-1 ring-slate-100 shadow-soft">
                <div className="flex gap-0.5 text-amber-400 mb-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed font-medium">“{t.text}”</p>
                <div className="mt-4 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-bold">
                    {t.name.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{t.name}</p>
                    <p className="text-xs text-slate-400 font-medium">{t.city}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* SSS */}
        <section className="bg-slate-50 py-16 px-4 border-t border-slate-100">
          <div className="max-w-3xl mx-auto">
            <h2 className="font-display text-3xl font-extrabold text-slate-900 text-center mb-10">Sıkça Sorulan Sorular</h2>
            <div className="space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={idx} className="bg-white ring-1 ring-slate-100 rounded-2xl overflow-hidden shadow-soft">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full flex justify-between items-center p-5 text-left font-bold text-slate-800 hover:text-brand-600 transition-colors"
                    >
                      <span>{item.question}</span>
                      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.25 }} className="flex-shrink-0 ml-3 text-brand-500">
                        <ChevronDown className="w-5 h-5" />
                      </motion.span>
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
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
