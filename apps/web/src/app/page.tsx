'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence, useInView, useReducedMotion } from 'framer-motion';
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
  Bus,
  Quote,
  Clock3,
} from 'lucide-react';
import { tripSearchSchema, TripSearch } from '@otobus/validators';
import { Button, CityAutocomplete, DatePicker, Skeleton } from '@otobus/ui';
import { ApiError, type City, type TripSummary } from '@otobus/api-client';
import { api } from '../lib/api';
import { IMAGES } from '../lib/images';
import { fadeUp, scaleIn, stagger, viewportOnce } from '../lib/motion';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { SeljukStar } from '../components/SeljukStar';
import { AnatolianTilePattern } from '../components/AnatolianTilePattern';

function formatTrtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
}

/** Süslü bölüm başlığı ayracı — baklava motifleri + ince degrade hatlar. */
function Ornament() {
  return (
    <div className="flex items-center justify-center gap-2 mt-3.5">
      <span className="h-px w-12 bg-gradient-to-r from-transparent via-kiremit-300/30 to-kiremit-400/60" />
      <svg viewBox="0 0 10 10" className="w-2 h-2 text-kiremit-300" fill="currentColor" aria-hidden="true"><path d="M5 0 L10 5 L5 10 L0 5Z" /></svg>
      <svg viewBox="0 0 12 12" className="w-3 h-3 text-kiremit-500" fill="currentColor" aria-hidden="true"><path d="M6 0 L12 6 L6 12 L0 6Z" /></svg>
      <svg viewBox="0 0 10 10" className="w-2 h-2 text-kiremit-300" fill="currentColor" aria-hidden="true"><path d="M5 0 L10 5 L5 10 L0 5Z" /></svg>
      <span className="h-px w-12 bg-gradient-to-l from-transparent via-kiremit-300/30 to-kiremit-400/60" />
    </div>
  );
}

/** Görünür olduğunda 0'dan hedefe sayan animasyonlu sayaç. */
function CountUp({ value, suffix = '', duration = 1600 }: { value: number; suffix?: string; duration?: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const rawReduce = useReducedMotion();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);
  const reduce = mounted ? !!rawReduce : false;
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setN(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration, reduce]);
  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}

interface FaqItem {
  question: string;
  answer: string;
}

export default function HomePage() {
  const [mounted, setMounted] = React.useState(false);
  const rawReduce = useReducedMotion();
  const reduce = mounted ? !!rawReduce : false;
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

  const {
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<TripSearch>({
    resolver: zodResolver(tripSearchSchema),
    defaultValues: { from: '', to: '', date: '', passengers: 1 },
  });

  React.useEffect(() => {
    setMounted(true);
    // Bugünün tarihini Türkiye yerel saatine göre alıp inputa set ediyoruz (SSR uyumsuzluğunu önler)
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    setValue('date', `${year}-${month}-${day}`);

    api
      .listCities()
      .then(setCities)
      .catch(() => setCities([]));
  }, [setValue]);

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

  const stats = [
    { icon: Award, value: 40, suffix: '+', label: 'Yıllık Tecrübe' },
    { icon: Bus, value: 120, suffix: '+', label: 'Günlük Sefer' },
    { icon: MapPin, value: 50, suffix: '+', label: 'Varış Noktası' },
    { icon: Star, value: 98, suffix: '%', label: 'Yolcu Memnuniyeti' },
  ];

  const popularRoutes = [
    { from: 'istanbul', to: 'ankara', fromName: 'İstanbul', toName: 'Ankara', price: 650, dur: '5s 30dk' },
    { from: 'istanbul', to: 'izmir', fromName: 'İstanbul', toName: 'İzmir', price: 700, dur: '6s 00dk' },
    { from: 'istanbul', to: 'antalya', fromName: 'İstanbul', toName: 'Antalya', price: 850, dur: '8s 00dk' },
    { from: 'ankara', to: 'izmir', fromName: 'Ankara', toName: 'İzmir', price: 700, dur: '7s 00dk' },
    { from: 'ankara', to: 'antalya', fromName: 'Ankara', toName: 'Antalya', price: 650, dur: '6s 00dk' },
    { from: 'istanbul', to: 'trabzon', fromName: 'İstanbul', toName: 'Trabzon', price: 1100, dur: '15s 00dk' },
    { from: 'ankara', to: 'konya', fromName: 'Ankara', toName: 'Konya', price: 450, dur: '3s 30dk' },
    { from: 'istanbul', to: 'bursa', fromName: 'İstanbul', toName: 'Bursa', price: 350, dur: '2s 30dk' },
  ];

  const testimonials = [
    { name: 'Mehmet A.', city: 'Trabzon', text: 'Yıllardır bu firmayla seyahat ediyorum, koltuklar çok rahat ve seferler hep dakik.' },
    { name: 'Ayşe K.', city: 'Ankara', text: 'Bileti telefondan saniyeler içinde aldım, koltuk seçimi çok kolaydı. Teşekkürler.' },
    { name: 'Hasan Y.', city: 'İstanbul', text: 'İkramlar ve personelin ilgisi gerçekten güzeldi. Gönül rahatlığıyla tavsiye ederim.' },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#faf8f5]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Otobüs Seyahat',
            url: 'http://localhost:3000',
            description: 'Anadolu’nun köklü firmasından konforlu ve güvenli şehirlerarası otobüs bileti.',
          }),
        }}
      />

      <SiteHeader />

      <main className="flex-grow">
        {/* HERO — gerçek görselli, katmanlı Anadolu kompozisyonu */}
        <section className="relative">
          <div className="relative min-h-[640px] flex items-center">
            {/* Görsel sarmalayıcı — overflow burada (açılır şehir listesi kırpılmasın), yavaş Ken Burns yakınlaşma */}
            <div className="absolute inset-0 overflow-hidden">
              <motion.div
                className="absolute inset-0"
                initial={reduce ? false : { scale: 1.12 }}
                animate={reduce ? false : { scale: 1 }}
                transition={{ duration: 2, ease: [0.22, 1, 0.36, 1] }}
              >
                <Image
                  src={IMAGES.hero}
                  alt="Alacakaranlıkta dağ yolunda şehirlerarası otobüs"
                  fill
                  priority
                  className="object-cover object-center"
                  sizes="100vw"
                />
              </motion.div>
            </div>
            {/* Katmanlı degrade — sol tarafı koyulaştırarak yazı okunurluğu + üst/alt karartma */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/65 to-slate-950/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/45" />
            <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_15%_50%,rgba(194,65,12,0.20),transparent_60%)]" />
            {/* İnce Anadolu deseni dokusu */}
            <AnatolianTilePattern opacity={0.04} color="#ffffff" />

            <div className="relative z-10 max-w-6xl mx-auto px-4 w-full py-16">
              <motion.div variants={stagger} initial="hidden" animate="show" className="max-w-2xl">
                <motion.span
                  variants={fadeUp}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-kiremit-950/40 text-kiremit-100 text-xs font-bold uppercase tracking-wider border border-kiremit-500/30 backdrop-blur"
                >
                  <Award className="w-3.5 h-3.5 text-kiremit-400" />
                  1985’ten Beri Anadolu’nun Yollarında
                </motion.span>
                <motion.h1
                  variants={fadeUp}
                  className="font-display text-4xl md:text-6xl font-extrabold tracking-tight text-white mt-5 leading-[1.05]"
                >
                  Memleket Yolu,
                  <br />
                  <span className="text-kiremit-300">Güvenli Bilet</span>
                </motion.h1>
                <motion.p variants={fadeUp} className="text-lg text-slate-200 mt-5 max-w-xl font-medium">
                  Yıllara dayanan tecrübeyle; sefer arayın, koltuğunuzu seçin ve güvenle yolculayın.
                </motion.p>
              </motion.div>

              {/* Arama paneli */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
                className="mt-10 bg-white rounded-3xl shadow-card border border-slate-200/80 p-6 md:p-7 max-w-5xl relative z-20"
              >
                {/* Üst ince kiremit aksan şeridi */}
                <div className="absolute top-0 left-8 right-8 h-0.5 bg-gradient-to-r from-transparent via-kiremit-400/60 to-transparent rounded-full" />

                <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-4 gap-5 items-end relative">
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
                        className="h-[42px] px-7 rounded-xl font-bold text-sm bg-kiremit-600 hover:bg-kiremit-700 text-white shadow-lg shadow-kiremit-600/25 flex items-center justify-center gap-2 min-w-[120px]"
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
                  <div className="flex items-center gap-2 text-xs text-amber-700 mt-4 bg-amber-50 p-2.5 rounded-xl border border-amber-100 font-medium relative z-10">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>Şehir verileri yükleniyor — API sunucusunun (Port 3001) açık olduğundan emin olun.</span>
                  </div>
                )}
              </motion.div>
            </div>

            {/* Aşağı kaydır ipucu */}
            {!reduce && (
              <motion.div
                aria-hidden
                className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/55 z-10 hidden md:block"
                animate={{ y: [0, 9, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ChevronDown className="w-7 h-7" />
              </motion.div>
            )}
          </div>

          {/* Güven şeridi */}
          <div className="bg-[#fcfaf7] border-b border-stone-200/50">
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="show"
              viewport={viewportOnce}
              className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-4"
            >
              {trustBadges.map((b) => (
                <motion.div key={b.title} variants={fadeUp} className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-kiremit-50 text-kiremit-700 flex items-center justify-center flex-shrink-0 border border-kiremit-100/50 shadow-sm">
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
          {loading && (
            <section className="max-w-6xl mx-auto py-12 px-4 scroll-mt-20">
              <div className="flex items-center justify-between mb-6">
                <Skeleton className="h-8 w-48 bg-slate-200" />
                <Skeleton className="h-6 w-24 rounded-full bg-slate-200" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Filtreler Skeleton */}
                <div className="bg-white rounded-3xl ring-1 ring-slate-100 p-6 shadow-soft h-fit space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                    <Skeleton className="h-5 w-16 bg-slate-200" />
                    <Skeleton className="h-4 w-12 bg-slate-200" />
                  </div>
                  <div className="space-y-3">
                    <Skeleton className="h-3 w-20 bg-slate-200" />
                    <Skeleton className="h-4 w-full bg-slate-200" />
                    <Skeleton className="h-4 w-5/6 bg-slate-200" />
                    <Skeleton className="h-4 w-4/5 bg-slate-200" />
                  </div>
                  <div className="space-y-3">
                    <Skeleton className="h-3 w-20 bg-slate-200" />
                    <Skeleton className="h-4 w-full bg-slate-200" />
                    <Skeleton className="h-4 w-5/6 bg-slate-200" />
                  </div>
                </div>
                {/* Liste Skeleton */}
                <div className="md:col-span-3 flex flex-col gap-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="bg-white ring-1 ring-slate-100 rounded-2xl p-6 shadow-soft flex flex-col md:flex-row justify-between items-center gap-6">
                      <div className="flex flex-col gap-2 w-full md:w-auto">
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-5 w-20 bg-slate-200" />
                          <Skeleton className="h-4 w-28 bg-slate-200" />
                        </div>
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-8 w-16 bg-slate-200" />
                          <div className="flex flex-col gap-1">
                            <Skeleton className="h-4 w-36 bg-slate-200" />
                            <Skeleton className="h-3 w-24 bg-slate-200" />
                          </div>
                        </div>
                        <Skeleton className="h-5 w-24 bg-slate-200" />
                      </div>
                      <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-50">
                        <div className="flex flex-col items-end">
                          <Skeleton className="h-3 w-12 mb-1 bg-slate-200" />
                          <Skeleton className="h-8 w-20 bg-slate-200" />
                        </div>
                        <Skeleton className="h-10 w-28 rounded-xl bg-slate-200" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
          {!loading && (results || error) && (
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

        {/* KÖKLÜ FİRMA — hikâye + sayaç animasyonlu istatistikler */}
        <section id="hakkimizda" className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-brand-950 text-white scroll-mt-20">
          <AnatolianTilePattern opacity={0.04} color="#ffffff" />
          {/* Yumuşak renk geçişi — komşu beyaz bölümlere eriyen kenarlar */}
          <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#faf8f5] to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#faf8f5] to-transparent pointer-events-none" />
          <div className="relative z-10 max-w-6xl mx-auto px-4 py-16 md:py-20 grid md:grid-cols-2 gap-10 lg:gap-16 items-center">
            <motion.div variants={scaleIn} initial="hidden" whileInView="show" viewport={viewportOnce} className="relative">
              <div className="relative aspect-[4/5] sm:aspect-[5/4] md:aspect-[4/5] rounded-3xl overflow-hidden ring-1 ring-white/10 shadow-card">
                <Image
                  src={IMAGES.heritage}
                  alt="Anadolu’nun köklü seyahat geleneği"
                  fill
                  sizes="(max-width: 768px) 100vw, 45vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
              </div>
              {/* Kilim köşe çerçeveleri */}
              <div className="absolute -top-3 -left-3 w-16 h-16 border-t-2 border-l-2 border-kiremit-500/70 rounded-tl-3xl" />
              <div className="absolute -bottom-3 -right-3 w-16 h-16 border-b-2 border-r-2 border-kiremit-500/70 rounded-br-3xl" />
            </motion.div>

            <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={viewportOnce}>
              <motion.span
                variants={fadeUp}
                className="inline-flex items-center gap-2 text-kiremit-300 text-xs font-bold uppercase tracking-widest"
              >
                <SeljukStar className="w-5 h-5" />
                Köklü Firma
              </motion.span>
              <motion.h2 variants={fadeUp} className="font-display text-3xl md:text-4xl font-extrabold mt-4 leading-tight">
                Anadolu’nun köklü <span className="text-kiremit-300">seyahat geleneği</span>
              </motion.h2>
              <motion.p variants={fadeUp} className="text-slate-300 mt-4 leading-relaxed max-w-lg">
                Kuşaklardır aynı titizlikle; bakımlı araçlarımız, deneyimli kaptanlarımız ve güler yüzlü ekibimizle
                memleketin dört bir yanına güven, konfor ve dakiklikle ulaştırıyoruz.
              </motion.p>

              <motion.div variants={fadeUp} className="grid grid-cols-2 gap-4 mt-8">
                {stats.map((s) => (
                  <div key={s.label} className="rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur-sm">
                    <span className="inline-flex w-9 h-9 rounded-xl bg-kiremit-500/15 text-kiremit-300 items-center justify-center">
                      <s.icon className="w-5 h-5" />
                    </span>
                    <p className="font-display text-3xl font-black mt-3 tracking-tight">
                      <CountUp value={s.value} suffix={s.suffix} />
                    </p>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5">{s.label}</p>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* POPÜLER DESTİNASYONLAR — gerçek görselli kartlar */}
        <section className="max-w-6xl mx-auto py-16 px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <h2 className="font-display text-3xl font-extrabold text-slate-900">Popüler Destinasyonlar</h2>
            <Ornament />
            <p className="text-slate-500 font-medium mt-3">Anadolu’nun gözde şehirlerine konforlu seferler.</p>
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
                variants={scaleIn}
                whileHover={{ y: -6 }}
                transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                onClick={() => selectPopularRoute('istanbul', d.slug === 'istanbul' ? 'ankara' : d.slug)}
                className="group relative rounded-3xl overflow-hidden ring-1 ring-slate-200/80 shadow-card aspect-[4/5] text-left"
              >
                <Image
                  src={d.img}
                  alt={`${d.name} otobüs seferleri`}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.09]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent" />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-t from-kiremit-900/45 to-transparent" />
                {/* Köşe Selçuk motifi */}
                <div className="absolute top-3 right-3 text-white/30 group-hover:text-kiremit-200/80 transition-colors duration-300">
                  <SeljukStar className="w-6 h-6" />
                </div>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-[11px] font-bold text-kiremit-200 uppercase tracking-wider">{d.note}</p>
                  <p className="text-white font-display font-extrabold text-xl leading-tight mt-0.5">{d.name}</p>
                  <span className="inline-flex items-center gap-1 text-white/85 text-xs font-bold mt-1.5 group-hover:text-white transition-colors">
                    Seferleri gör <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>
        </section>

        {/* POPÜLER HATLAR — gerçek güzergahlar, tıklayınca arar */}
        <section id="populer-hatlar" className="max-w-6xl mx-auto py-16 px-4 scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <h2 className="font-display text-3xl font-extrabold text-slate-900">Popüler Hatlar</h2>
            <Ornament />
            <p className="text-slate-500 font-medium mt-3">En çok tercih edilen güzergahlarda uygun fiyatlı seferler.</p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {popularRoutes.map((r) => (
              <motion.button
                key={`${r.from}-${r.to}`}
                variants={scaleIn}
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                onClick={() => selectPopularRoute(r.from, r.to)}
                className="group text-left bg-white rounded-2xl border border-slate-200/80 shadow-soft hover:shadow-card hover:border-brand-200 transition-all p-5"
              >
                <div className="flex items-center gap-2 text-slate-800">
                  <span className="font-display font-extrabold text-lg leading-tight">{r.fromName}</span>
                  <ArrowRight className="w-4 h-4 text-kiremit-500 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
                  <span className="font-display font-extrabold text-lg leading-tight">{r.toName}</span>
                </div>
                <div className="flex items-center gap-3 mt-2 text-xs font-medium text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="w-3.5 h-3.5" /> {r.dur}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Bus className="w-3.5 h-3.5" /> Her gün
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-400 font-semibold">başlayan fiyatlarla</span>
                  <span className="font-display text-xl font-black text-brand-600 tracking-tight">
                    {r.price} <span className="text-sm font-bold">₺</span>
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>
        </section>

        {/* NEDEN BİZ */}
        <section className="bg-[#faf6f0]/70 border-y border-stone-200/50 py-16 px-4 relative overflow-hidden">
          <AnatolianTilePattern color="#a8a29e" />
          <div className="max-w-6xl mx-auto relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.5 }}
              className="text-center mb-12"
            >
              <h2 className="font-display text-3xl font-extrabold text-slate-900">Neden Otobüs Seyahat?</h2>
              <Ornament />
              <p className="text-slate-500 font-medium max-w-lg mx-auto mt-3">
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
                  variants={scaleIn}
                  whileHover={{ y: -5 }}
                  className="bg-white rounded-2xl p-6 border-t-4 border-kiremit-600 shadow-soft hover:shadow-card transition-shadow relative overflow-hidden"
                >
                  <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-kiremit-600 to-kiremit-800 text-white flex items-center justify-center shadow-soft">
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
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <h2 className="font-display text-3xl font-extrabold text-slate-900">Yolcularımız Ne Diyor?</h2>
            <Ornament />
          </motion.div>
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            className="grid grid-cols-1 md:grid-cols-3 gap-5"
          >
            {testimonials.map((t) => (
              <motion.div
                key={t.name}
                variants={scaleIn}
                whileHover={{ y: -4 }}
                className="bg-white rounded-2xl p-6 border border-stone-100 shadow-soft hover:shadow-card transition-shadow relative overflow-hidden"
              >
                <Quote className="absolute top-4 right-4 w-9 h-9 text-kiremit-100" />
                <div className="absolute -bottom-2 -right-2 text-stone-100/60 w-16 h-16 pointer-events-none">
                  <SeljukStar className="w-full h-full" />
                </div>
                <div className="flex gap-0.5 text-amber-400 mb-3 relative z-10">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed font-medium relative z-10">“{t.text}”</p>
                <div className="mt-4 flex items-center gap-3 relative z-10">
                  <span className="w-9 h-9 rounded-full bg-kiremit-50 text-kiremit-700 border border-kiremit-100/60 flex items-center justify-center text-sm font-bold">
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
        <section id="sss" className="bg-[#faf6f0]/70 border-t border-stone-200/50 py-16 px-4 relative overflow-hidden scroll-mt-20">
          <AnatolianTilePattern color="#a8a29e" />
          <div className="max-w-3xl mx-auto relative z-10">
            <h2 className="font-display text-3xl font-extrabold text-slate-900 text-center">Sıkça Sorulan Sorular</h2>
            <div className="mb-10">
              <Ornament />
            </div>
            <div className="space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={idx} className="bg-white border border-stone-100 rounded-2xl overflow-hidden shadow-soft">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full flex justify-between items-center p-5 text-left font-bold text-slate-800 hover:text-kiremit-600 transition-colors"
                    >
                      <span>{item.question}</span>
                      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.25 }} className="flex-shrink-0 ml-3 text-kiremit-600">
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

        {/* KAPANIŞ ÇAĞRISI */}
        <section className="relative overflow-hidden bg-gradient-to-r from-kiremit-600 to-kiremit-700 text-white">
          <AnatolianTilePattern opacity={0.07} color="#ffffff" />
          <div className="relative z-10 max-w-5xl mx-auto px-4 py-16 text-center">
            <motion.h2
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.5 }}
              className="font-display text-3xl md:text-4xl font-extrabold"
            >
              Yolculuğunuz bir tık uzakta
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="text-kiremit-50/90 mt-3 max-w-xl mx-auto font-medium"
            >
              Seferinizi seçin, koltuğunuzu ayırtın; e-biletiniz QR koduyla anında cebinizde.
            </motion.p>
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.5, delay: 0.16 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })}
              className="mt-8 inline-flex items-center gap-2 bg-white text-kiremit-700 font-bold px-7 py-3.5 rounded-xl shadow-lg hover:shadow-xl transition-shadow"
            >
              <Search className="w-4 h-4" /> Hemen Sefer Ara
            </motion.button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
