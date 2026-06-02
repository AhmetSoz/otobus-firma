'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button, Input } from '@otobus/ui';
import { ApiError, type TicketResult } from '@otobus/api-client';
import { api } from '../../lib/api';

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

export default function TicketQueryPage() {
  const [pnr, setPnr] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [ticket, setTicket] = React.useState<TicketResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);
  const [cancelLoading, setCancelLoading] = React.useState(false);

  // Parse URL query params (for redirect scan QR)
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryPnr = params.get('pnr');
    const queryLastName = params.get('lastName');
    if (queryPnr && queryLastName) {
      setPnr(queryPnr);
      setLastName(queryLastName);
      queryTicket(queryPnr, queryLastName);
    }
  }, []);

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pnr || !lastName) {
      setError('Lütfen PNR kodu ve soyadı alanlarını doldurunuz.');
      return;
    }
    queryTicket(pnr, lastName);
  };

  const queryTicket = async (targetPnr: string, targetLastName: string) => {
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    setTicket(null);
    try {
      const res = await api.getTicket(targetPnr, targetLastName);
      setTicket(res);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : 'Bilet bulunamadı. Lütfen bilgileri kontrol edin.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!ticket) return;

    if (!window.confirm('Biletinizi iptal etmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) {
      return;
    }

    setCancelLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await api.cancelBooking(ticket.pnr, lastName);
      setSuccessMsg(res.message || 'Biletiniz başarıyla iptal edildi ve ücret iadesi yapıldı.');
      // Refresh ticket details
      await queryTicket(ticket.pnr, lastName);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : 'İptal işlemi sırasında hata oluştu.');
    } finally {
      setCancelLoading(false);
    }
  };

  // Check if trip departure is > 6 hours away
  const canCancel = React.useMemo(() => {
    if (!ticket || !ticket.trip.departureAt) return false;
    const timeDiffMs = new Date(ticket.trip.departureAt).getTime() - Date.now();
    const hoursDiff = timeDiffMs / (1000 * 60 * 60);
    return hoursDiff > 6 && ticket.status === 'TICKETED';
  }, [ticket]);

  // Hours left to departure
  const hoursLeft = React.useMemo(() => {
    if (!ticket || !ticket.trip.departureAt) return 0;
    const timeDiffMs = new Date(ticket.trip.departureAt).getTime() - Date.now();
    return Math.max(0, timeDiffMs / (1000 * 60 * 60));
  }, [ticket]);

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col">
      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-indigo-600 text-sm font-semibold hover:underline flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Aramaya dön
          </Link>
          <span className="text-sm font-bold text-gray-900">Bilet Sorgulama</span>
        </div>
      </header>

      <main className="flex-grow max-w-4xl mx-auto px-4 py-10 w-full">
        <div className="max-w-md mx-auto bg-white rounded-3xl border border-gray-100 shadow-sm p-6 mb-8">
          <h2 className="text-lg font-bold text-slate-800 mb-4 border-b border-gray-50 pb-2">PNR ile Bilet Sorgula</h2>
          <form onSubmit={handleQuerySubmit} className="space-y-4">
            <Input
              label="PNR Kodu"
              placeholder="Örn: X1Y2Z3"
              value={pnr}
              onChange={(e) => setPnr(e.target.value.toUpperCase())}
            />
            <Input
              label="Yolcu Soyadı"
              placeholder="Soyadı giriniz"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
            <Button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
            >
              {loading ? 'Sorgulanıyor...' : 'Bilet Bul'}
            </Button>
          </form>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3.5 rounded-2xl text-sm mb-6 flex items-center gap-2 font-medium max-w-md mx-auto">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3.5 rounded-2xl text-sm mb-6 flex items-center gap-2 font-medium max-w-md mx-auto">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{successMsg}</span>
          </div>
        )}

        {ticket && (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-lg p-6 md:p-8 max-w-xl mx-auto space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-lg">Bilet Detayları</h3>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Seyahat Durumu:{' '}
                  <span
                    className={`font-bold px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wider ${
                      ticket.status === 'TICKETED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ticket.status === 'CANCELLED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {ticket.status === 'TICKETED' ? 'Biletlendi' : ticket.status === 'CANCELLED' ? 'İptal Edildi' : ticket.status}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-400 font-bold block">PNR KODU</span>
                <span className="text-indigo-600 tracking-wider text-xl font-black">{ticket.pnr}</span>
              </div>
            </div>

            {/* Travel info */}
            <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-2">
              <h4 className="font-bold text-slate-800 text-sm">Sefer Bilgileri</h4>
              <div className="text-xs text-gray-500 font-semibold space-y-1">
                <p>Güzergah: <span className="text-slate-800 font-bold">{ticket.trip.origin} → {ticket.trip.dest}</span></p>
                <p>Kalkış Tarihi: <span className="text-slate-800 font-bold">{formatTrt(ticket.trip.departureAt)}</span></p>
                <p>Tutar: <span className="text-slate-800 font-bold">{ticket.totalAmount} {ticket.currency}</span></p>
              </div>
            </div>

            {/* Passenger info */}
            <div className="border border-gray-100 rounded-2xl p-5 space-y-3">
              <h4 className="font-bold text-slate-800 text-sm">Yolcu ve Koltuk Bilgileri</h4>
              <div className="space-y-2">
                {ticket.passengers.map((p, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs border-b border-gray-50 pb-2 last:border-b-0 last:pb-0">
                    <span className="font-bold text-slate-700">Koltuk {p.seatNo}</span>
                    <span className="text-gray-500 font-semibold">{p.firstName} {p.lastName}</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                      p.gender === 'MALE' || p.gender === 'male' ? 'bg-blue-50 text-blue-700' : 'bg-pink-50 text-pink-700'
                    }`}>
                      {p.gender === 'MALE' || p.gender === 'male' ? 'Bay' : 'Bayan'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-2">
              {ticket.status === 'TICKETED' && (
                <a
                  href={`http://localhost:3001/tickets/${ticket.pnr}/pdf?lastName=${encodeURIComponent(lastName)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md transition-transform hover:-translate-y-0.5 active:translate-y-0 text-sm flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  E-Bilet PDF İndir
                </a>
              )}

              {ticket.status === 'TICKETED' && (
                <div className="pt-2 border-t border-gray-50">
                  {canCancel ? (
                    <div>
                      <Button
                        onClick={handleCancelBooking}
                        disabled={cancelLoading}
                        className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold shadow text-sm"
                      >
                        {cancelLoading ? 'İptal Ediliyor...' : 'Bileti İptal Et ve İade Al'}
                      </Button>
                      <p className="text-[10px] text-gray-400 font-semibold mt-2 text-center">
                        Seyahatinizin kalkış saatine {hoursLeft.toFixed(1)} saat kalmıştır. İptal kesintisiz yapılacaktır.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <Button
                        disabled
                        className="w-full py-3 rounded-2xl bg-gray-200 text-gray-400 font-bold text-sm cursor-not-allowed border-none shadow-none"
                      >
                        İptal Edilemez
                      </Button>
                      <p className="text-[10px] text-red-500 font-bold mt-2 text-center">
                        {hoursLeft <= 6 
                          ? `Seyahate 6 saat veya daha az kala bilet iptali yapılamaz (Kalan süre: ${hoursLeft.toFixed(1)} saat).`
                          : 'Bu bilet iptal edilebilir durumda değildir.'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="bg-slate-900 text-slate-400 py-6 border-t border-slate-800 text-center text-xs font-semibold">
        © 2026 OTOBÜSPLATFORMU · KVKK ve U-ETDS Uyumlu · e-Bilet Altyapısı
      </footer>
    </div>
  );
}
