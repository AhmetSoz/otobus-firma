'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button, Input, Stepper, SeatMap, CountdownTimer, Skeleton } from '@otobus/ui';
import { ArrowLeft, AlertTriangle, Check, Download } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ApiError, type SeatCell, type TripDetail } from '@otobus/api-client';
import { api } from '../../../lib/api';
import { SiteHeader } from '../../../components/SiteHeader';
import { SiteFooter } from '../../../components/SiteFooter';

type Gender = 'male' | 'female';

// 4 Adım: 1. Koltuk Seçimi, 2. Yolcu Bilgileri, 3. Ödeme, 4. Bilet Onayı
type StepNumber = 1 | 2 | 3 | 4;

interface PassengerForm {
  seatNo: string;
  gender: Gender;
  firstName: string;
  lastName: string;
  tckn: string;
}

function formatTrt(iso: string): string {
  return new Date(iso).toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
}

function SeljukStar({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="5" y="5" width="14" height="14" rx="1" />
      <rect x="5" y="5" width="14" height="14" rx="1" transform="rotate(45 12 12)" />
      <circle cx="12" cy="12" r="3" className="fill-current opacity-15" />
      <circle cx="12" cy="12" r="1" className="fill-current" />
    </svg>
  );
}

function AnatolianTilePattern() {
  return (
    <svg className="absolute inset-0 w-full h-full opacity-[0.025] pointer-events-none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="anatolian-tile" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M40 0 L80 40 L40 80 L0 40 Z" fill="none" stroke="currentColor" strokeWidth="1" />
          <rect x="30" y="30" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(45 40 40)" />
          <circle cx="40" cy="40" r="4" fill="currentColor" />
          <path d="M0 0 L10 10 M80 0 L70 10 M0 80 L10 70 M80 80 L70 70" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#anatolian-tile)" />
    </svg>
  );
}


// Cinsiyet kuralı (komşu kontrolü)
function pairNeighbor(seats: SeatCell[], seatNo: string): SeatCell | null {
  const target = seats.find((s) => s.seatNo === seatNo);
  if (!target) return null;
  const row = seats.filter((s) => s.row === target.row).sort((a, b) => a.col - b.col);
  const idx = row.findIndex((s) => s.seatNo === seatNo);
  const pairIdx = idx % 2 === 0 ? idx + 1 : idx - 1;
  return row[pairIdx] ?? null;
}

function allowedGender(seats: SeatCell[], seatNo: string): 'any' | Gender {
  const n = pairNeighbor(seats, seatNo);
  if (!n || n.status === 'AVAILABLE' || n.gender === 'EMPTY') return 'any';
  return n.gender === 'MALE' ? 'male' : 'female';
}

export default function TripDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const shouldReduceMotion = useReducedMotion();
  const [shakeTrigger, setShakeTrigger] = React.useState(0);

  const shakeAnimation = React.useMemo(() => {
    if (shouldReduceMotion || shakeTrigger === 0) return {};
    return {
      x: [0, -10, 10, -10, 10, -5, 5, -2, 2, 0],
    };
  }, [shakeTrigger, shouldReduceMotion]);

  const [trip, setTrip] = React.useState<TripDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // checkout state
  const [step, setStep] = React.useState<StepNumber>(1);
  const [selected, setSelected] = React.useState<Map<string, Gender>>(new Map());
  const [holdToken, setHoldToken] = React.useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = React.useState(0);
  const [passengers, setPassengers] = React.useState<PassengerForm[]>([]);
  const [contactPhone, setContactPhone] = React.useState('');
  
  // payment state
  const [bookingId, setBookingId] = React.useState<string | null>(null);
  const [pnr, setPnr] = React.useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = React.useState('');
  const [cardHolder, setCardHolder] = React.useState('');
  const [cardNumber, setCardNumber] = React.useState('');
  const [cardExpiry, setCardExpiry] = React.useState('');
  const [cardCvc, setCardCvc] = React.useState('');
  const [paymentLoading, setPaymentLoading] = React.useState(false);

  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(() => {
    if (!id) return;
    setLoading(true);
    api
      .getTrip(id)
      .then(setTrip)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Sefer yüklenemedi'))
      .finally(() => setLoading(false));
  }, [id]);

  React.useEffect(load, [load]);

  const seats = trip?.seats ?? [];

  const toggleSeat = (seat: SeatCell) => {
    if (seat.status !== 'AVAILABLE') return;
    setError(null);
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(seat.seatNo)) {
        next.delete(seat.seatNo);
      } else {
        if (next.size >= 4) return prev;
        const allow = allowedGender(seats, seat.seatNo);
        next.set(seat.seatNo, allow === 'female' ? 'female' : 'male');
      }
      return next;
    });
  };

  const setGender = (seatNo: string, g: Gender) =>
    setSelected((prev) => new Map(prev).set(seatNo, g));

  // Koltuk tutma (Hold) isteği
  const onHold = async () => {
    if (selected.size === 0 || !trip) return;
    setBusy(true);
    setError(null);
    try {
      const picks = [...selected.entries()].map(([no, gender]) => ({ no, gender }));
      const res = await api.holdSeats({ tripId: trip.id, seats: picks });
      
      setHoldToken(res.holdToken);
      setSecondsLeft(Math.max(0, Math.floor((new Date(res.expiresAt).getTime() - Date.now()) / 1000)));
      setPassengers(
        picks.map((p) => ({ seatNo: p.no, gender: p.gender, firstName: '', lastName: '', tckn: '' })),
      );
      setStep(2);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Koltuklar tutulamadı');
      load();
    } finally {
      setBusy(false);
    }
  };

  const onCancel = async () => {
    if (holdToken) await api.releaseHold(holdToken).catch(() => undefined);
    setHoldToken(null);
    setStep(1);
    setSelected(new Map());
    setPassengers([]);
    setBookingId(null);
    setPnr(null);
    load();
  };

  // Yolcu formu doğrulama ve Rezervasyon Oluşturma (Step 2 -> 3)
  const onCompletePassengers = async () => {
    if (!holdToken) return;

    // Validate passenger fields
    const hasEmptyFields = passengers.some(p => !p.firstName || !p.lastName || !p.tckn);
    if (hasEmptyFields) {
      setError('Lütfen tüm yolcuların Ad, Soyad ve TCKN alanlarını doldurun.');
      setShakeTrigger((prev) => prev + 1);
      return;
    }

    if (!contactPhone) {
      setError('Lütfen iletişim telefon numaranızı doldurun.');
      setShakeTrigger((prev) => prev + 1);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const booking = await api.createBooking({
        holdToken,
        contactPhone: contactPhone || undefined,
        passengers: passengers.map((p) => ({
          seatNo: p.seatNo,
          firstName: p.firstName,
          lastName: p.lastName,
          tckn: p.tckn,
          gender: p.gender,
        })),
      });

      setBookingId(booking.bookingId);
      setPnr(booking.pnr);
      setIdempotencyKey(`idemp_${Math.random().toString(36).substring(2)}`);
      setStep(3);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Rezervasyon oluşturulurken bir hata oluştu');
    } finally {
      setBusy(false);
    }
  };

  // Ödemeyi başlatma ve tamamlama (Step 3 -> 4)
  const onPay = async () => {
    if (!bookingId || !idempotencyKey) return;

    if (!cardHolder || !cardNumber || !cardExpiry || !cardCvc) {
      setError('Lütfen tüm kart alanlarını doldurunuz.');
      setShakeTrigger((prev) => prev + 1);
      return;
    }

    setPaymentLoading(true);
    setError(null);
    try {
      const result = await api.initiatePayment(
        { bookingId },
        idempotencyKey
      );

      if (result.status === 'TICKETED') {
        setStep(4);
      } else {
        throw new Error('Ödeme onaylanamadı. Lütfen daha sonra tekrar deneyin.');
      }
    } catch (e: any) {
      setError(e instanceof ApiError ? e.message : e.message || 'Ödeme sırasında hata oluştu');
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleTimerExpire = () => {
    setHoldToken(null);
    setStep(1);
    setSelected(new Map());
    setPassengers([]);
    setBookingId(null);
    setPnr(null);
    setError('Koltuk tutma süreniz dolduğu için işlemler iptal edildi. Lütfen tekrar koltuk seçiniz.');
    load();
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col relative overflow-hidden font-sans">
      <AnatolianTilePattern />
      <SiteHeader />
      <div className="bg-white border-b border-slate-100 sticky top-16 z-30 relative z-40">
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <Link href="/" className="text-kiremit-600 text-sm font-semibold hover:underline flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" />
            Aramaya dön
          </Link>
          {holdToken && step !== 4 && (
            <CountdownTimer seconds={secondsLeft} onExpire={handleTimerExpire} />
          )}
        </div>
      </div>

      <main className="flex-grow w-full max-w-4xl mx-auto px-4 py-8 relative z-10">
        {/* Stepper progress tracker */}
        <div className="bg-white rounded-3xl border border-stone-100 shadow-card p-6 mb-8">

          <Stepper
            steps={['Koltuk Seçimi', 'Yolcu Bilgileri', 'Ödeme', 'Bilet Onayı']}
            currentStep={step}
          />
        </div>

        {loading && (
          <div className="space-y-8">
            {/* Sefer Bilgi Kartı Skeleton */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2 w-full md:w-auto">
                <Skeleton className="h-5 w-24 bg-slate-200" />
                <Skeleton className="h-8 w-64 bg-slate-200" />
                <Skeleton className="h-4 w-40 bg-slate-200" />
              </div>
              <div className="text-left md:text-right space-y-1">
                <Skeleton className="h-3 w-16 bg-slate-200 ml-auto" />
                <Skeleton className="h-8 w-28 bg-slate-200 ml-auto" />
              </div>
            </div>

            {/* İki Sütunlu Yerleşim Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Koltuk Haritası Sütunu */}
              <div className="md:col-span-2 bg-white rounded-3xl border border-gray-100 shadow-sm p-6 flex flex-col items-center">
                <Skeleton className="h-6 w-32 mb-6 bg-slate-200" />
                {/* Otobüs Kabini Skeleton */}
                <div className="w-full max-w-sm border-4 border-slate-100 rounded-3xl p-6 space-y-6">
                  {/* Ön taraf */}
                  <div className="flex justify-between items-center pb-4 border-b-2 border-dashed border-slate-100">
                    <Skeleton className="h-8 w-8 rounded-full bg-slate-200" />
                    <Skeleton className="h-8 w-12 bg-slate-200" />
                  </div>
                  {/* Koltuk sıraları */}
                  {[1, 2, 3, 4, 5].map((row) => (
                    <div key={row} className="flex justify-between gap-4">
                      <div className="flex gap-2">
                        <Skeleton className="h-8 w-8 bg-slate-200" />
                        <Skeleton className="h-8 w-8 bg-slate-200" />
                      </div>
                      <div className="w-8" /> {/* Koridor */}
                      <Skeleton className="h-8 w-8 bg-slate-200" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Bilgi / Özet Sütunu */}
              <div className="space-y-6">
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                  <Skeleton className="h-6 w-24 bg-slate-200" />
                  <Skeleton className="h-12 w-full bg-slate-200" />
                  <Skeleton className="h-4 w-40 bg-slate-200" />
                  <div className="border-t border-slate-100 pt-4 space-y-2">
                    <div className="flex justify-between">
                      <Skeleton className="h-4 w-20 bg-slate-200" />
                      <Skeleton className="h-4 w-12 bg-slate-200" />
                    </div>
                    <div className="flex justify-between">
                      <Skeleton className="h-4 w-16 bg-slate-200" />
                      <Skeleton className="h-4 w-16 bg-slate-200" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3.5 rounded-2xl text-sm mb-6 flex items-center gap-2.5 font-medium">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {trip && step !== 4 && (
          <div className="bg-white rounded-3xl border-t-4 border-kiremit-600 border-x border-b border-stone-100 shadow-card p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-md bg-kiremit-50 text-kiremit-700 text-[10px] font-bold uppercase border border-kiremit-100 tracking-wider">
                {trip.bus.busType.name}
              </span>
              <h1 className="text-2xl font-black text-slate-800 tracking-tight mt-2">
                {trip.route.originCity.name} → {trip.route.destCity.name}
              </h1>
              <p className="text-gray-400 text-xs font-semibold mt-1">
                Kalkış: {formatTrt(trip.departureAt)}
              </p>
            </div>
            <div className="text-left md:text-right border-t md:border-t-0 pt-3 md:pt-0 border-gray-100">
              <span className="text-xs text-gray-400 font-semibold block">Bilet Ücreti</span>
              <span className="text-2xl font-black text-kiremit-700">{trip.basePrice} ₺</span>
            </div>
          </div>
        )}

        {/* ADIM 1: Koltuk seçimi */}
        <AnimatePresence mode="wait">
          {trip && step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-8"
            >
            <div className="md:col-span-2">
              <SeatMap
                layoutType={trip.layoutType as any}
                seats={seats.map((s) => ({
                  seatNo: s.seatNo,
                  row: s.row,
                  col: s.col,
                  isAisle: s.isAisle,
                  status: s.status as any,
                  gender: s.gender as any,
                }))}
                selectedSeats={[...selected.keys()]}
                onSeatClick={(seatNo) => {
                  const seat = seats.find((s) => s.seatNo === seatNo);
                  if (seat) toggleSeat(seat);
                }}
              />
            </div>

            <div className="bg-white rounded-3xl border border-stone-100 shadow-card p-6 h-fit flex flex-col gap-5 relative overflow-hidden">
              <div className="absolute -bottom-2 -right-2 text-stone-100/50 w-16 h-16 pointer-events-none">
                <SeljukStar className="w-full h-full" />
              </div>
              <h2 className="font-bold text-slate-800 border-b border-gray-50 pb-2 relative z-10">Seçim Detayı</h2>
              {selected.size === 0 ? (
                <p className="text-sm text-gray-400 font-semibold text-center py-6 relative z-10">Koltuk şemasından koltuk seçiniz (en fazla 4 koltuk).</p>
              ) : (
                <div className="space-y-4 relative z-10">
                  {[...selected.entries()].map(([no, g]) => {
                    const allow = allowedGender(seats, no);
                    return (
                      <div key={no} className="flex items-center justify-between gap-2 border-b border-gray-50 pb-3">
                        <span className="font-bold text-slate-700 text-sm">Koltuk {no}</span>
                        <div className="flex bg-gray-100 p-0.5 rounded-xl">
                          <button
                            type="button"
                            disabled={allow === 'female'}
                            onClick={() => setGender(no, 'male')}
                            className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-all ${
                              g === 'male'
                                ? 'bg-blue-500 text-white shadow-sm'
                                : 'text-gray-500 hover:text-gray-700 disabled:opacity-40'
                            }`}
                          >
                            Bay
                          </button>
                          <button
                            type="button"
                            disabled={allow === 'male'}
                            onClick={() => setGender(no, 'female')}
                            className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-all ${
                              g === 'female'
                                ? 'bg-pink-500 text-white shadow-sm'
                                : 'text-gray-500 hover:text-gray-700 disabled:opacity-40'
                            }`}
                          >
                            Bayan
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  <div className="pt-2 flex justify-between text-sm">
                    <span className="text-gray-500 font-semibold">Toplam Tutar</span>
                    <span className="font-black text-kiremit-700 text-lg">
                      {(Number(trip.basePrice) * selected.size).toFixed(2)} ₺
                    </span>
                  </div>
                </div>
              )}
              <Button
                onClick={onHold}
                disabled={selected.size === 0 || busy}
                className="w-full py-3 rounded-2xl bg-kiremit-600 hover:bg-kiremit-700 text-white font-bold shadow-md tracking-wide mt-2 relative z-10"
              >
                {busy ? 'Koltuklar Ayırtılıyor...' : 'Yolcu Bilgilerine Geç'}
              </Button>
            </div>
            </motion.div>
          )}


          {/* ADIM 2: Yolcu bilgileri */}
          {trip && step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, y: 15 }}
              animate={{ ...shakeAnimation, opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-3xl border border-stone-100 shadow-card p-6 space-y-6"
            >
            <h2 className="font-bold text-slate-800 text-lg border-b border-gray-50 pb-3">Yolcu ve İletişim Bilgileri</h2>
            
            <div className="space-y-4">
              {passengers.map((p, i) => (
                <div key={p.seatNo} className="border border-gray-100 rounded-2xl p-5 bg-gray-50/50 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="text-sm font-bold text-slate-800">
                      Koltuk No: <span className="text-kiremit-600">{p.seatNo}</span>
                    </span>

                    <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      p.gender === 'male' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'
                    }`}>
                      {p.gender === 'male' ? 'Bay' : 'Bayan'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      label="Yolcu Adı"
                      placeholder="Ad"
                      value={p.firstName}
                      onChange={(e) => updatePax(setPassengers, i, 'firstName', e.target.value)}
                    />
                    <Input
                      label="Yolcu Soyadı"
                      placeholder="Soyad"
                      value={p.lastName}
                      onChange={(e) => updatePax(setPassengers, i, 'lastName', e.target.value)}
                    />
                    <Input
                      label="TC Kimlik No (TCKN)"
                      placeholder="11 haneli TCKN"
                      maxLength={11}
                      value={p.tckn}
                      onChange={(e) => updatePax(setPassengers, i, 'tckn', e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h3 className="font-bold text-slate-800 text-sm mb-4">İletişim Bilgileri (E-Bilet PNR gönderimi için)</h3>
              <div className="max-w-md">
                <Input
                  label="Cep Telefonu"
                  placeholder="+905555555555"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-4 pt-4">
              <Button
                onClick={onCompletePassengers}
                disabled={busy}
                className="px-8 py-3 rounded-2xl bg-kiremit-600 hover:bg-kiremit-700 text-white font-bold shadow-md"
              >
                {busy ? 'Rezervasyon Oluşturuluyor...' : 'Ödeme Bilgilerine Geç'}
              </Button>
              <Button
                variant="outline"
                onClick={onCancel}
                disabled={busy}
                className="px-6 py-3 rounded-2xl border-stone-200 text-stone-500 hover:bg-stone-50 font-bold"
              >
                Koltuk Seçimine Dön
              </Button>
            </div>

            </motion.div>
          )}

          {/* ADIM 3: Ödeme */}
          {trip && step === 3 && bookingId && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, y: 15 }}
              animate={{ ...shakeAnimation, opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-8"
            >
            {/* Visual Credit Card Input Form */}
            <div className="md:col-span-2 bg-white rounded-3xl border border-stone-100 shadow-card p-6 space-y-6">

              <h2 className="font-bold text-slate-800 text-lg border-b border-gray-50 pb-3">Kredi / Banka Kartı ile Ödeme</h2>
              
              <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-2xl text-xs font-semibold flex items-center gap-2.5">
                <svg className="w-5 h-5 flex-shrink-0 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>TEST ÖDEME SİSTEMİ: Kart numarası, isim ve son kullanma tarihini test amaçlı rastgele doldurabilirsiniz.</span>
              </div>

              <div className="space-y-4">
                <Input
                  label="Kart Üzerindeki İsim Soyisim"
                  placeholder="İsim Soyisim"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                />
                <div className="relative">
                  <Input
                    label="Kart Numarası"
                    placeholder="0000 0000 0000 0000"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim())}
                  />
                  <div className="absolute right-3 bottom-2 flex items-center h-[38px]">
                    {cardNumber.startsWith('4') && (
                      <span className="text-[10px] font-extrabold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 shadow-sm uppercase tracking-wider">VISA</span>
                    )}
                    {cardNumber.startsWith('5') && (
                      <span className="text-[10px] font-extrabold text-kiremit-700 bg-kiremit-50 px-2.5 py-1 rounded-lg border border-kiremit-200 shadow-sm uppercase tracking-wider">MasterCard</span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Son Kullanma Tarihi"
                    placeholder="AA/YY"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                  />
                  <Input
                    label="Güvenlik Kodu (CVC)"
                    placeholder="000"
                    maxLength={3}
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={onPay}
                  disabled={paymentLoading}
                  className="px-8 py-3 rounded-2xl bg-kiremit-600 hover:bg-kiremit-700 text-white font-bold shadow-md flex items-center gap-2"
                >
                  {paymentLoading ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Ödeme Yapılıyor...
                    </>
                  ) : (
                    'Güvenli Ödeme Yap'
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={onCancel}
                  disabled={paymentLoading}
                  className="px-6 py-3 rounded-2xl border-stone-200 text-stone-500 hover:bg-stone-50 font-bold"
                >
                  İptal Et
                </Button>
              </div>

            </div>

            {/* Price Info Sidebar */}
            <div className="bg-white rounded-3xl border border-stone-100 shadow-card p-6 h-fit space-y-4 relative overflow-hidden">
              <div className="absolute -bottom-2 -right-2 text-stone-100/50 w-16 h-16 pointer-events-none">
                <SeljukStar className="w-full h-full" />
              </div>
              <h3 className="font-bold text-slate-800 border-b border-gray-50 pb-2 relative z-10">Rezervasyon Özeti</h3>
              <div className="text-xs text-gray-400 font-semibold space-y-2 relative z-10">
                <div className="flex justify-between">
                  <span>PNR Kodu</span>
                  <span className="text-slate-800 font-bold">{pnr}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bilet Sayısı</span>
                  <span className="text-slate-800 font-bold">{passengers.length} Adet</span>
                </div>
                <div className="flex justify-between">
                  <span>Koltuk No</span>
                  <span className="text-slate-800 font-bold">{passengers.map(p => p.seatNo).join(', ')}</span>
                </div>
              </div>
              <div className="border-t border-gray-50 pt-3 flex justify-between text-sm relative z-10">
                <span className="text-gray-500 font-bold">Toplam Ödeme</span>
                <span className="font-black text-kiremit-700 text-lg">
                  {(Number(trip.basePrice) * passengers.length).toFixed(2)} ₺
                </span>
              </div>
            </div>

            </motion.div>
          )}

          {/* ADIM 4: Başarılı Bilet Onayı */}
          {step === 4 && pnr && passengers.length > 0 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              className="bg-white rounded-3xl border border-emerald-100 shadow-xl p-8 max-w-xl mx-auto text-center space-y-6 relative overflow-hidden"
            >
            <div className="absolute -bottom-2 -right-2 text-stone-100/30 w-24 h-24 pointer-events-none">
              <SeljukStar className="w-full h-full" />
            </div>
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mx-auto border border-emerald-100 relative z-10">
              <Check className="w-8 h-8" strokeWidth={3} />
            </div>
            
            <div className="relative z-10">
              <h2 className="text-2xl font-black text-slate-800">Biletiniz Başarıyla Kesildi!</h2>
              <p className="text-slate-400 text-sm font-semibold mt-1">İyi yolculuklar dileriz. Bilet detayları aşağıdadır.</p>
            </div>

            <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-3 text-left relative z-10">
              <div className="flex justify-between border-b border-gray-100 pb-2 text-sm font-bold text-slate-800">
                <span>PNR KODU:</span>
                <span className="text-kiremit-700 tracking-widest text-lg font-black">{pnr}</span>
              </div>

              <div className="text-xs text-gray-500 font-semibold space-y-1.5">
                {trip && (
                  <p>Sefer: <span className="text-slate-800 font-bold">{trip.route.originCity.name} → {trip.route.destCity.name}</span></p>
                )}
                {trip && (
                  <p>Kalkış Tarihi: <span className="text-slate-800 font-bold">{formatTrt(trip.departureAt)}</span></p>
                )}
                <p>Koltuklar: <span className="text-slate-800 font-bold">{passengers.map(p => p.seatNo).join(', ')}</span></p>
                <p>Yolcular: <span className="text-slate-800 font-bold">{passengers.map(p => `${p.firstName} ${p.lastName}`).join(', ')}</span></p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <a
                href={`http://localhost:3001/tickets/${pnr}/pdf?lastName=${encodeURIComponent(passengers[0]!.lastName)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-lg transition-transform hover:-translate-y-0.5 active:translate-y-0 text-sm flex items-center justify-center gap-2"
              >
                <Download className="w-5 h-5" />
                PDF E-Bilet İndir
              </a>
              <Link href="/">
                <Button className="w-full py-3.5 rounded-2xl border-gray-300 text-gray-500 bg-white border hover:bg-gray-50 font-bold text-sm">
                  Yeni Arama Yap
                </Button>
              </Link>
            </div>
            
            <p className="text-[11px] text-gray-400 font-medium">Biletinizi PNR kodunuz ve soyadınız ile her zaman "Bilet Sorgula" sayfasından sorgulayabilir, indirebilir veya seyahate 6 saat kalana kadar iptal edebilirsiniz.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <SiteFooter />
    </div>
  );
}

function updatePax(
  setter: React.Dispatch<React.SetStateAction<PassengerForm[]>>,
  index: number,
  key: keyof PassengerForm,
  value: string,
) {
  setter((prev) => prev.map((p, i) => (i === index ? { ...p, [key]: value } : p)));
}
