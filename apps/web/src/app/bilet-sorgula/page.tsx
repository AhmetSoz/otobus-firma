'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  AlertCircle, 
  CheckCircle, 
  Calendar, 
  Ticket, 
  Download, 
  Trash2, 
  ArrowRight, 
  Clock, 
  ArrowLeft 
} from 'lucide-react';
import { Button, Input } from '@otobus/ui';
import { ApiError, type TicketResult } from '@otobus/api-client';
import { api } from '../../lib/api';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';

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

const containerVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } }
};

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
    <div className="min-h-screen bg-stone-50/50 flex flex-col font-sans relative overflow-hidden">
      <AnatolianTilePattern />
      <SiteHeader />

      <main className="flex-grow max-w-5xl mx-auto px-4 py-12 w-full relative z-10">
        {/* Back Link */}
        <div className="max-w-md mx-auto md:max-w-none mb-6">
          <Link 
            href="/" 
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-kiremit-600 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Aramaya Dön
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Query Form Box */}
          <div className="md:col-span-4 w-full bg-white rounded-3xl border-t-4 border-kiremit-600 border-x border-b border-stone-100 shadow-card p-6 relative overflow-hidden">
            {/* Köşe Kilim Süslemeleri */}
            <div className="absolute top-0 left-0 w-6 h-6 text-kiremit-600/10 pointer-events-none">
              <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M0 0 L32 0 M0 0 L0 32 M0 8 L24 8 M8 0 L8 24" />
              </svg>
            </div>
            <div className="absolute bottom-0 right-0 w-6 h-6 text-kiremit-600/10 pointer-events-none rotate-180">
              <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M0 0 L32 0 M0 0 L0 32 M0 8 L24 8 M8 0 L8 24" />
              </svg>
            </div>

            <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-slate-100 relative z-10">
              <Search className="w-5 h-5 text-kiremit-600" />
              <h2 className="text-base font-extrabold text-slate-800">PNR ile Bilet Sorgula</h2>
            </div>
            
            <form onSubmit={handleQuerySubmit} className="space-y-4 relative z-10">
              <Input
                label="PNR Kodu"
                placeholder="Örn: X1Y2Z3"
                value={pnr}
                onChange={(e) => setPnr(e.target.value.toUpperCase())}
              />
              <Input
                label="Yolcu Soyadı"
                placeholder="Soyadınızı girin"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
              <Button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-kiremit-600 hover:bg-kiremit-700 text-white font-bold text-sm shadow-md transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-1.5">
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sorgulanıyor...
                  </span>
                ) : (
                  'Bileti Sorgula'
                )}
              </Button>
            </form>
          </div>

          {/* Results/Ticket Display Box */}
          <div className="md:col-span-8 w-full space-y-6">
            <AnimatePresence mode="wait">
              {/* Errors or Success Alert boxes */}
              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-red-50 border border-red-100 text-red-700 px-4 py-3.5 rounded-xl text-sm flex items-center gap-2.5 font-medium shadow-sm"
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              {successMsg && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-4 py-3.5 rounded-xl text-sm flex items-center gap-2.5 font-medium shadow-sm"
                >
                  <CheckCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{successMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {!ticket && !loading && !error && !successMsg && (
              <div className="text-center py-16 bg-white rounded-3xl border border-stone-100 shadow-soft relative overflow-hidden">
                <div className="absolute bottom-2 right-2 text-stone-100/50 w-24 h-24 pointer-events-none">
                  <SeljukStar className="w-full h-full" />
                </div>
                <Ticket className="w-12 h-12 mx-auto text-kiremit-300 stroke-[1.5]" />
                <h3 className="text-base font-bold text-slate-700 mt-4">Henüz bir sorgulama yapmadınız</h3>
                <p className="text-xs text-slate-500 mt-2 max-w-xs mx-auto">
                  Sol taraftaki formdan PNR kodunuzu ve soyadınızı girerek bilet detaylarınıza ulaşabilirsiniz.
                </p>
              </div>
            )}

            {loading && (
              <div className="text-center py-20 bg-white rounded-3xl border border-stone-100 shadow-soft">
                <svg className="animate-spin h-8 w-8 text-kiremit-600 mx-auto" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <p className="text-sm font-bold text-slate-600 mt-4">Bilet detayları yükleniyor...</p>
              </div>
            )}


            <AnimatePresence>
              {ticket && (
                <motion.div
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  className="space-y-6"
                >
                  {/* Retro ticket pass component */}
                  <div className="relative bg-white rounded-3xl border-2 border-kiremit-100 shadow-soft overflow-hidden flex flex-col md:flex-row">
                    {/* Retro Notch Left */}
                    <div className="hidden md:block absolute left-[72%] top-0 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-stone-50 border-2 border-kiremit-100 z-10" />
                    {/* Retro Notch Right */}
                    <div className="hidden md:block absolute left-[72%] bottom-0 -translate-x-1/2 translate-y-1/2 w-8 h-8 rounded-full bg-stone-50 border-2 border-kiremit-100 z-10" />

                    {/* Ticket Details Left (72%) */}
                    <div className="p-6 md:p-8 flex-grow md:w-[72%] md:border-r-2 md:border-dashed md:border-kiremit-100 relative">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-6">
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-8 bg-kiremit-50 text-kiremit-700 rounded-lg flex items-center justify-center font-bold">
                            <Ticket className="w-4 h-4" />
                          </span>
                          <div>
                            <span className="text-xs text-slate-400 font-bold block leading-none">PNR KODU</span>
                            <span className="text-lg font-black text-kiremit-700 tracking-wider">{ticket.pnr}</span>
                          </div>
                        </div>


                        <div>
                          <span
                            className={`font-bold px-2.5 py-0.5 rounded text-[10px] uppercase tracking-wider ${
                              ticket.status === 'TICKETED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                : ticket.status === 'CANCELLED'
                                ? 'bg-red-50 text-red-700 border border-red-100'
                                : 'bg-amber-50 text-amber-700 border border-amber-100'
                            }`}
                          >
                            {ticket.status === 'TICKETED' ? 'Biletlendi' : ticket.status === 'CANCELLED' ? 'İptal Edildi' : ticket.status}
                          </span>
                        </div>
                      </div>

                      {/* Travel Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                        <div className="space-y-1">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">GÜZERGAH</span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 text-sm">{ticket.trip.origin}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-bold text-slate-800 text-sm">{ticket.trip.dest}</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">KALKIŞ ZAMANI</span>
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4 text-kiremit-600" />
                            <span className="font-bold text-slate-800 text-sm">{formatTrt(ticket.trip.departureAt)}</span>
                          </div>
                        </div>

                      </div>

                      {/* Passenger Details */}
                      <div className="space-y-3">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">YOLCU VE KOLTUK BİLGİLERİ</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {ticket.passengers.map((p, idx) => (
                            <div 
                              key={idx} 
                              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-700">
                                  {p.seatNo}
                                </span>
                                <span className="text-slate-800 font-bold">{p.firstName} {p.lastName}</span>
                              </div>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                p.gender === 'MALE' || p.gender === 'male' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-pink-50 text-pink-700 border border-pink-100'
                              }`}>
                                {p.gender === 'MALE' || p.gender === 'male' ? 'Bay' : 'Bayan'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Ticket Details Right (28%) */}
                    <div className="p-6 md:p-8 bg-slate-50/50 md:w-[28%] flex flex-col items-center justify-between gap-6 relative">
                      {/* QR verification area */}
                      <div className="flex flex-col items-center text-center">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-2.5">BİLET DOĞRULAMA</span>
                        <div className="w-32 h-32 bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex items-center justify-center relative">
                          <Image 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(`http://localhost:3000/bilet-sorgula?pnr=${ticket.pnr}&lastName=${encodeURIComponent(lastName)}`)}`} 
                            alt="Bilet QR Kod"
                            width={112}
                            height={112}
                            unoptimized
                            className="w-28 h-28"
                          />
                        </div>
                      </div>

                      <div className="w-full space-y-2.5 text-center">
                        <span className="text-[10px] font-black text-slate-400 block">TOPLAM TUTAR</span>
                        <span className="text-2xl font-black text-kiremit-700 leading-none">
                          {ticket.totalAmount} <span className="text-xs font-bold">{ticket.currency}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions (Download / Cancel) */}
                  <div className="bg-white rounded-3xl border border-stone-100 shadow-soft p-6 space-y-4">
                    {ticket.status === 'TICKETED' && (
                      <a
                        href={`http://localhost:3001/v1/tickets/${ticket.pnr}/pdf?lastName=${encodeURIComponent(lastName)}`}
                        target="_blank"
                        className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-md transition-all hover:-translate-y-0.5 active:translate-y-0 text-sm flex items-center justify-center gap-2"
                      >

                        <Download className="w-4 h-4" />
                        E-Bilet PDF İndir
                      </a>
                    )}

                    {ticket.status === 'TICKETED' && (
                      <div className="border-t border-slate-100 pt-4">
                        {canCancel ? (
                          <div className="space-y-3">
                            <Button
                              onClick={handleCancelBooking}
                              disabled={cancelLoading}
                              className="w-full py-3 rounded-xl bg-kiremit-600 hover:bg-kiremit-700 text-white font-bold text-sm flex items-center justify-center gap-2"
                            >
                              <Trash2 className="w-4 h-4" />
                              {cancelLoading ? 'Bilet İptal Ediliyor...' : 'Bileti İptal Et ve İade Al'}
                            </Button>
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3">
                              <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
                              <span>Seyahate {hoursLeft.toFixed(1)} saat kalmıştır. Kesintisiz iptal edebilirsiniz.</span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <Button
                              disabled
                              className="w-full py-3 rounded-xl bg-slate-100 text-slate-400 font-bold text-sm cursor-not-allowed border-none shadow-none"
                            >
                              İptal Edilemez
                            </Button>
                            <div className="flex items-start gap-2.5 text-xs font-bold text-kiremit-700 bg-kiremit-50 border border-kiremit-100 rounded-xl p-3">
                              <AlertCircle className="w-4 h-4 text-kiremit-600 flex-shrink-0 mt-0.5" />
                              <span>
                                {hoursLeft <= 6 
                                  ? `Kalkış saatine 6 saat veya daha az kala bilet iptali yapılamaz (Kalan süre: ${hoursLeft.toFixed(1)} saat).`
                                  : 'Bu bilet iptal edilebilir durumda değildir.'}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
