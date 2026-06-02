'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button, Input } from '@otobus/ui';
import { ApiError, type SeatCell, type TripDetail } from '@otobus/api-client';
import { api } from '../../../lib/api';

type Gender = 'male' | 'female';
type Step = 'select' | 'passengers' | 'done';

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
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
}

// Cinsiyet kuralı (backend ile aynı): satır içi soldan ikişerli çift.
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

  const [trip, setTrip] = React.useState<TripDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [step, setStep] = React.useState<Step>('select');
  const [selected, setSelected] = React.useState<Map<string, Gender>>(new Map());
  const [holdToken, setHoldToken] = React.useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = React.useState(0);
  const [passengers, setPassengers] = React.useState<PassengerForm[]>([]);
  const [contactPhone, setContactPhone] = React.useState('');
  const [pnr, setPnr] = React.useState<string | null>(null);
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

  // Geri sayım
  React.useEffect(() => {
    if (step !== 'passengers' || !holdToken) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          setHoldToken(null);
          setStep('select');
          setSelected(new Map());
          setError('Süre doldu, koltuklar serbest bırakıldı. Lütfen tekrar seçin.');
          load();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [step, holdToken, load]);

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
      setStep('passengers');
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
    setStep('select');
    setSelected(new Map());
    setPassengers([]);
    load();
  };

  const onComplete = async () => {
    if (!holdToken) return;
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
      await api.confirmBooking(booking.pnr);
      setPnr(booking.pnr);
      setStep('done');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Rezervasyon tamamlanamadı');
    } finally {
      setBusy(false);
    }
  };

  const rows = React.useMemo(() => {
    const map = new Map<number, SeatCell[]>();
    for (const s of seats) {
      const arr = map.get(s.row) ?? [];
      arr.push(s);
      map.set(s.row, arr);
    }
    return [...map.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([row, list]) => ({ row, seats: list.sort((a, b) => a.col - b.col) }));
  }, [seats]);

  function seatClass(seat: SeatCell): string {
    if (selected.has(seat.seatNo)) {
      return selected.get(seat.seatNo) === 'female'
        ? 'bg-pink-500 border-pink-600 text-white'
        : 'bg-blue-500 border-blue-600 text-white';
    }
    if (seat.status === 'SOLD' || seat.status === 'HELD') {
      if (seat.gender === 'FEMALE') return 'bg-pink-200 border-pink-300 text-pink-700 cursor-not-allowed';
      if (seat.gender === 'MALE') return 'bg-blue-200 border-blue-300 text-blue-700 cursor-not-allowed';
      return 'bg-gray-300 border-gray-400 text-gray-500 cursor-not-allowed';
    }
    if (seat.status === 'BLOCKED') return 'bg-gray-200 border-gray-300 text-gray-400 cursor-not-allowed';
    return 'bg-white border-brand-300 text-gray-700 hover:border-brand-500 hover:bg-brand-50 cursor-pointer';
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-brand-600 text-sm font-medium hover:underline">
            ← Aramaya dön
          </Link>
          {step === 'passengers' && (
            <span className="text-sm font-semibold text-amber-600">⏱ Kalan süre {mm}:{ss}</span>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {loading && <p className="text-gray-500 py-12 text-center">Yükleniyor…</p>}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
            {error}
          </div>
        )}

        {trip && step !== 'done' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-6">
            <h1 className="text-2xl font-bold text-gray-900">
              {trip.route.originCity.name} → {trip.route.destCity.name}
            </h1>
            <p className="text-gray-500 mt-1">
              {formatTrt(trip.departureAt)} · {trip.bus.busType.name} · {trip.basePrice} ₺/kişi
            </p>
          </div>
        )}

        {/* ADIM 1: Koltuk seçimi */}
        {trip && step === 'select' && (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex flex-col gap-2 items-center bg-gray-50 rounded-lg p-6 border border-gray-100">
                {rows.map(({ row, seats: rs }) => (
                  <div key={row} className="flex gap-2 items-center">
                    {rs.map((seat) => (
                      <button
                        key={seat.id}
                        type="button"
                        onClick={() => toggleSeat(seat)}
                        title={`Koltuk ${seat.seatNo}`}
                        className={`w-10 h-10 rounded-md border-2 flex items-center justify-center text-xs font-semibold ${seatClass(seat)} ${seat.isAisle ? 'mr-4' : ''}`}
                      >
                        {seat.seatNo}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 mt-4 text-xs text-gray-600">
                <Legend className="bg-white border-brand-300" label="Boş" />
                <Legend className="bg-blue-200 border-blue-300" label="Erkek dolu" />
                <Legend className="bg-pink-200 border-pink-300" label="Kadın dolu" />
                <Legend className="bg-blue-500 border-blue-600" label="Seçimin (E)" />
                <Legend className="bg-pink-500 border-pink-600" label="Seçimin (K)" />
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 h-fit">
              <h2 className="font-bold text-gray-900 mb-3">Seçilen Koltuklar</h2>
              {selected.size === 0 ? (
                <p className="text-sm text-gray-400">Haritadan koltuk seçin (en fazla 4).</p>
              ) : (
                <div className="space-y-3">
                  {[...selected.entries()].map(([no, g]) => {
                    const allow = allowedGender(seats, no);
                    return (
                      <div key={no} className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-700">Koltuk {no}</span>
                        <div className="flex gap-1">
                          <GenderBtn active={g === 'male'} disabled={allow === 'female'} onClick={() => setGender(no, 'male')} label="Erkek" />
                          <GenderBtn active={g === 'female'} disabled={allow === 'male'} onClick={() => setGender(no, 'female')} label="Kadın" />
                        </div>
                      </div>
                    );
                  })}
                  <div className="border-t border-gray-100 pt-3 flex justify-between text-sm">
                    <span className="text-gray-500">Toplam</span>
                    <span className="font-extrabold text-brand-600">
                      {(Number(trip.basePrice) * selected.size).toFixed(2)} ₺
                    </span>
                  </div>
                </div>
              )}
              <Button onClick={onHold} disabled={selected.size === 0 || busy} className="w-full mt-4 font-bold">
                {busy ? 'Tutuluyor…' : 'Devam Et'}
              </Button>
            </div>
          </div>
        )}

        {/* ADIM 2: Yolcu bilgileri */}
        {trip && step === 'passengers' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
            <h2 className="font-bold text-gray-900">Yolcu Bilgileri</h2>
            {passengers.map((p, i) => (
              <div key={p.seatNo} className="border border-gray-100 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-3 text-sm font-semibold text-brand-600">
                  Koltuk {p.seatNo} · {p.gender === 'male' ? 'Erkek' : 'Kadın'}
                </div>
                <Input label="Ad" value={p.firstName} onChange={(e) => updatePax(setPassengers, i, 'firstName', e.target.value)} />
                <Input label="Soyad" value={p.lastName} onChange={(e) => updatePax(setPassengers, i, 'lastName', e.target.value)} />
                <Input label="TCKN" value={p.tckn} onChange={(e) => updatePax(setPassengers, i, 'tckn', e.target.value)} />
              </div>
            ))}
            <Input label="İletişim Telefonu" placeholder="+90555..." value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            <div className="flex gap-3">
              <Button onClick={onComplete} disabled={busy} className="font-bold">
                {busy ? 'Tamamlanıyor…' : 'Rezervasyonu Tamamla'}
              </Button>
              <Button variant="outline" onClick={onCancel} disabled={busy}>
                İptal
              </Button>
            </div>
            <p className="text-xs text-gray-400">
              Not: Gerçek ödeme (iyzico 3D Secure) Faz 3'te eklenecek. Şimdilik rezervasyon
              ödemesiz onaylanır.
            </p>
          </div>
        )}

        {/* ADIM 3: Sonuç */}
        {step === 'done' && pnr && (
          <div className="bg-white rounded-xl border border-green-200 shadow-sm p-8 text-center">
            <div className="text-4xl mb-3">🎫</div>
            <h2 className="text-xl font-bold text-gray-900">Rezervasyon Tamamlandı!</h2>
            <p className="text-gray-500 mt-2">PNR kodunuz:</p>
            <p className="text-3xl font-extrabold text-brand-600 tracking-widest my-3">{pnr}</p>
            <p className="text-sm text-gray-500">Biletinizi PNR + soyad ile sorgulayabilirsiniz.</p>
            <Link href="/">
              <Button className="mt-6 font-bold">Ana Sayfaya Dön</Button>
            </Link>
          </div>
        )}
      </main>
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

function GenderBtn({ active, disabled, onClick, label }: { active: boolean; disabled?: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`text-xs px-2 py-1 rounded border ${
        active ? 'bg-brand-500 text-white border-brand-600' : 'bg-white text-gray-600 border-gray-300'
      } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
    >
      {label}
    </button>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`w-5 h-5 rounded border-2 ${className}`} />
      {label}
    </span>
  );
}
