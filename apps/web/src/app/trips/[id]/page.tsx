'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ApiError, type SeatCell, type TripDetail } from '@otobus/api-client';
import { api } from '../../../lib/api';

function formatTrt(iso: string): string {
  return new Date(iso).toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
}

function seatClasses(seat: SeatCell): string {
  if (seat.status === 'SOLD') {
    if (seat.gender === 'MALE') return 'bg-blue-200 border-blue-400 text-blue-700 cursor-not-allowed';
    if (seat.gender === 'FEMALE') return 'bg-pink-200 border-pink-400 text-pink-700 cursor-not-allowed';
    return 'bg-gray-300 border-gray-400 text-gray-500 cursor-not-allowed';
  }
  if (seat.status === 'BLOCKED') return 'bg-gray-200 border-gray-300 text-gray-400 cursor-not-allowed';
  if (seat.status === 'HELD') return 'bg-amber-100 border-amber-400 text-amber-700 cursor-not-allowed';
  return 'bg-white border-brand-300 text-gray-700 hover:border-brand-500 hover:bg-brand-50';
}

export default function TripDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [trip, setTrip] = React.useState<TripDetail | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getTrip(id)
      .then((t) => setTrip(t))
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Sefer yüklenemedi'))
      .finally(() => setLoading(false));
  }, [id]);

  const rows = React.useMemo(() => {
    if (!trip) return [] as Array<{ row: number; seats: SeatCell[] }>;
    const map = new Map<number, SeatCell[]>();
    for (const s of trip.seats) {
      const arr = map.get(s.row) ?? [];
      arr.push(s);
      map.set(s.row, arr);
    }
    return [...map.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([row, seats]) => ({ row, seats: seats.sort((a, b) => a.col - b.col) }));
  }, [trip]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/" className="text-brand-600 text-sm font-medium hover:underline">
            ← Aramaya dön
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {loading && <p className="text-gray-500 py-12 text-center">Yükleniyor…</p>}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {trip && (
          <>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-6">
              <h1 className="text-2xl font-bold text-gray-900">
                {trip.route.originCity.name} → {trip.route.destCity.name}
              </h1>
              <p className="text-gray-500 mt-1">
                {formatTrt(trip.departureAt)} · {trip.bus.busType.name} · {trip.bus.plate}
              </p>
              <p className="text-brand-600 font-extrabold text-2xl mt-3">{trip.basePrice} ₺</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900">Koltuk Düzeni ({trip.layoutType})</h2>
                <span className="text-xs text-gray-400">Şoför ön tarafta</span>
              </div>

              <div className="flex flex-col gap-2 items-center bg-gray-50 rounded-lg p-6 border border-gray-100">
                {rows.map(({ row, seats }) => (
                  <div key={row} className="flex gap-2 items-center">
                    {seats.map((seat) => (
                      <div
                        key={seat.id}
                        title={`Koltuk ${seat.seatNo}`}
                        className={`w-10 h-10 rounded-md border-2 flex items-center justify-center text-xs font-semibold select-none ${seatClasses(
                          seat,
                        )} ${seat.isAisle ? 'mr-4' : ''}`}
                      >
                        {seat.seatNo}
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-4 mt-6 text-xs text-gray-600">
                <Legend className="bg-white border-brand-300" label="Boş" />
                <Legend className="bg-blue-200 border-blue-400" label="Dolu (Erkek)" />
                <Legend className="bg-pink-200 border-pink-400" label="Dolu (Kadın)" />
                <Legend className="bg-gray-300 border-gray-400" label="Dolu / Kapalı" />
              </div>

              <p className="text-sm text-gray-500 mt-6 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                ℹ️ Koltuk seçimi ve rezervasyon <strong>Faz 2</strong>'de aktif olacak (koltuk kilidi +
                cinsiyet kuralı). Şu an harita yalnızca görüntülenmektedir.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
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
