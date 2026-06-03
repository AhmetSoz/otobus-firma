'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  User, 
  Lock, 
  Mail, 
  Phone, 
  Ticket, 
  LogOut, 
  Calendar, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle,
  Armchair
} from 'lucide-react';
import { Button } from '@otobus/ui';
import { ApiError, type UserProfile } from '@otobus/api-client';
import { api, setAccessToken, getAccessToken } from '../../lib/api';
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

export default function MyTicketsPage() {
  const [token, setToken] = React.useState<string | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [bookings, setBookings] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  // Auth form states
  const [isLoginView, setIsLoginView] = React.useState(true);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [phoneInput, setPhoneInput] = React.useState('');
  const [authLoading, setAuthLoading] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);

  // Active tab state
  const [activeTab, setActiveTab] = React.useState<'active' | 'past'>('active');

  // Load auth state and data
  React.useEffect(() => {
    const activeToken = getAccessToken();
    setToken(activeToken);
    if (activeToken) {
      loadUserData();
    } else {
      setLoading(false);
    }
  }, []);

  const loadUserData = async () => {
    setLoading(true);
    setError(null);
    try {
      const userProfile = await api.me();
      setProfile(userProfile);
      const userBookings = await api.getUserBookings();
      setBookings(userBookings);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : 'Kullanıcı verileri yüklenirken hata oluştu.');
      // Token might be invalid/expired, clear it
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError('E-posta ve şifre alanlarını doldurunuz.');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await api.login({ email, password });
      setAccessToken(res.accessToken);
      setToken(res.accessToken);
      setSuccess('Başarıyla giriş yapıldı!');
      await loadUserData();
    } catch (err: any) {
      setAuthError(err instanceof ApiError ? err.message : 'Giriş yapılamadı. Şifre veya e-posta hatalı.');
      setAuthLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !firstName || !lastName) {
      setAuthError('Lütfen zorunlu alanları (Ad, Soyad, E-posta, Şifre) doldurunuz.');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      await api.register({
        email,
        password,
        firstName,
        lastName,
        phone: phoneInput || undefined,
      });
      setSuccess('Kaydınız başarıyla oluşturuldu! Şimdi giriş yapabilirsiniz.');
      setIsLoginView(true);
      setAuthError(null);
    } catch (err: any) {
      setAuthError(err instanceof ApiError ? err.message : 'Kayıt sırasında bir hata oluştu.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setAccessToken(null);
    setToken(null);
    setProfile(null);
    setBookings([]);
    setSuccess('Çıkış yapıldı.');
  };

  // Categorize bookings
  const categorizedBookings = React.useMemo(() => {
    const now = Date.now();
    const active: any[] = [];
    const past: any[] = [];

    bookings.forEach(b => {
      // Find first passenger's trip departure time to check future/past
      const departureTime = b.passengers?.[0]?.trip?.departureAt;
      if (!departureTime) return;

      const depDate = new Date(departureTime).getTime();
      if (depDate > now && b.status !== 'CANCELLED') {
        active.push(b);
      } else {
        past.push(b);
      }
    });

    return { active, past };
  }, [bookings]);

  return (
    <div className="min-h-screen bg-stone-50/50 flex flex-col font-sans relative overflow-hidden">
      <AnatolianTilePattern />
      <SiteHeader />

      <main className="flex-grow max-w-5xl mx-auto px-4 py-12 w-full relative z-10">
        {loading ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-stone-100 shadow-soft">
            <svg className="animate-spin h-8 w-8 text-kiremit-600 mx-auto" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-sm font-bold text-slate-600 mt-4">Kullanıcı verileri yükleniyor...</p>
          </div>
        ) : !token ? (
          /* Authentication Screen (Login / Register Card) */
          <div className="max-w-md mx-auto bg-white rounded-3xl border-t-4 border-kiremit-600 border-x border-b border-stone-100 shadow-card overflow-hidden">
            {/* Form Headers */}
            <div className="bg-stone-50 border-b border-stone-100 px-6 py-4 flex items-center justify-around text-sm font-bold">
              <button
                onClick={() => { setIsLoginView(true); setAuthError(null); }}
                className={`pb-1 border-b-2 transition-all ${isLoginView ? 'border-kiremit-600 text-kiremit-600' : 'border-transparent text-slate-400'}`}
              >
                Giriş Yap
              </button>
              <button
                onClick={() => { setIsLoginView(false); setAuthError(null); }}
                className={`pb-1 border-b-2 transition-all ${!isLoginView ? 'border-kiremit-600 text-kiremit-600' : 'border-transparent text-slate-400'}`}
              >
                Yeni Üyelik
              </button>
            </div>


            <div className="p-6 md:p-8">
              {authError && (
                <div className="bg-red-50 border border-red-100 text-red-700 px-4 py-3.5 rounded-xl text-xs flex items-center gap-2.5 font-medium mb-5">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{authError}</span>
                </div>
              )}
              {success && (
                <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-4 py-3.5 rounded-xl text-xs flex items-center gap-2.5 font-medium mb-5">
                  <CheckCircle className="w-5 h-5 flex-shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              {isLoginView ? (
                /* Login Form */
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5 mb-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      E-Posta Adresi
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="adsoyad@ornek.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs shadow-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5 mb-1">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      Şifre
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Şifrenizi girin"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs shadow-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 rounded-xl font-bold text-sm bg-kiremit-600 hover:bg-kiremit-700 text-white shadow-md mt-6"
                  >
                    {authLoading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
                  </Button>

                </form>
              ) : (
                /* Register Form */
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 block mb-1">Adınız</label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Ahmet"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs shadow-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 block mb-1">Soyadınız</label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Yılmaz"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs shadow-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5 mb-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      E-Posta Adresi *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="adsoyad@ornek.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs shadow-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5 mb-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      Telefon Numarası
                    </label>
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="+905555555555"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs shadow-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5 mb-1">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      Şifre *
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="En az 8 karakter"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs shadow-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 rounded-xl font-bold text-sm bg-kiremit-600 hover:bg-kiremit-700 text-white shadow-md mt-6"
                  >
                    {authLoading ? 'Kaydediliyor...' : 'Üye Ol'}
                  </Button>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* Dashboard View (Authenticated Customer Profile + Bookings) */
          <div className="space-y-8">
            {/* Profile Overview Card */}
            <div className="bg-white rounded-3xl border border-stone-100 shadow-card p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden">
              <div className="absolute -bottom-2 -right-2 text-stone-100/50 w-20 h-20 pointer-events-none">
                <SeljukStar className="w-full h-full" />
              </div>
              <div className="flex items-center gap-3.5 relative z-10">
                <span className="w-12 h-12 rounded-2xl bg-kiremit-50 text-kiremit-700 flex items-center justify-center font-bold border border-kiremit-100/50">
                  <User className="w-6 h-6 stroke-[1.5]" />
                </span>

                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
                    Hoş geldiniz, {profile?.firstName} {profile?.lastName}
                  </h2>
                  <p className="text-xs text-slate-400 font-semibold mt-1">
                    {profile?.email} {profile?.phone ? `• ${profile.phone}` : ''}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="text-xs px-4 py-2 rounded-xl text-red-600 border-red-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200 font-bold flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Çıkış Yap
              </Button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-100 text-red-700 px-4 py-3.5 rounded-xl text-xs flex items-center gap-2.5 font-medium">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Bookings Section */}
            <div className="space-y-6">
              {/* Tab Selector */}
              <div className="flex items-center gap-3 border-b border-stone-100 pb-3">
                <button
                  onClick={() => setActiveTab('active')}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'active' 
                      ? 'bg-kiremit-50 text-kiremit-800 border border-kiremit-100' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Aktif Seferlerim ({categorizedBookings.active.length})
                </button>
                <button
                  onClick={() => setActiveTab('past')}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                    activeTab === 'past' 
                      ? 'bg-kiremit-50 text-kiremit-800 border border-kiremit-100' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Geçmiş Yolculuklarım ({categorizedBookings.past.length})
                </button>
              </div>


              {/* Bookings List */}
              <div className="space-y-4">
                {activeTab === 'active' && categorizedBookings.active.length === 0 && (
                  <div className="text-center py-16 bg-white rounded-3xl border border-slate-100 shadow-soft">
                    <Ticket className="w-12 h-12 mx-auto text-slate-300 stroke-[1.5]" />
                    <h3 className="text-base font-bold text-slate-700 mt-4">Aktif seyahatiniz bulunmuyor</h3>
                    <p className="text-xs text-slate-500 mt-2 max-w-xs mx-auto">
                      Yaklaşan otobüs seferiniz bulunmamaktadır. Ana sayfadan bilet araması yapabilirsiniz.
                    </p>
                  </div>
                )}

                {activeTab === 'past' && categorizedBookings.past.length === 0 && (
                  <div className="text-center py-16 bg-white rounded-3xl border border-slate-100 shadow-soft">
                    <Ticket className="w-12 h-12 mx-auto text-slate-300 stroke-[1.5]" />
                    <h3 className="text-base font-bold text-slate-700 mt-4">Geçmiş yolculuğunuz bulunmuyor</h3>
                    <p className="text-xs text-slate-500 mt-2 max-w-xs mx-auto">
                      Daha önce tamamladığınız veya iptal edilen bir seyahat kaydına rastlanmadı.
                    </p>
                  </div>
                )}

                {/* Booking Cards */}
                {(activeTab === 'active' ? categorizedBookings.active : categorizedBookings.past).map((b) => {
                  const firstP = b.passengers?.[0];
                  const trip = firstP?.trip;
                  if (!trip) return null;

                  return (
                    <motion.div
                      key={b.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white rounded-3xl border border-stone-100 shadow-soft p-5 sm:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden"
                    >
                      <div className="absolute -bottom-2 -right-2 text-stone-100/50 w-16 h-16 pointer-events-none">
                        <SeljukStar className="w-full h-full" />
                      </div>
                      <div className="space-y-2.5 flex-grow relative z-10">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-black text-kiremit-700 bg-kiremit-50 border border-kiremit-100/55 px-2 py-0.5 rounded">
                            PNR: {b.pnr}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                            b.status === 'TICKETED' || b.status === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : b.status === 'CANCELLED'
                              ? 'bg-red-50 text-red-700 border border-red-100'
                              : 'bg-amber-50 text-amber-700 border border-amber-100'
                          }`}>
                            {b.status === 'TICKETED' ? 'Biletlendi' : b.status === 'CANCELLED' ? 'İptal Edildi' : b.status}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold">
                            • Satın Alma: {new Date(b.createdAt).toLocaleDateString('tr-TR')}
                          </span>
                        </div>

                        {/* Route and Time */}
                        <div className="flex items-center gap-4">
                          <div>
                            <span className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
                              {trip.route.originCity.name} 
                              <ArrowRight className="w-4 h-4 text-slate-400" /> 
                              {trip.route.destCity.name}
                            </span>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold mt-1">
                              <Calendar className="w-3.5 h-3.5 text-kiremit-600" />
                              <span>{formatTrt(trip.departureAt)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Passengers detail */}
                        <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-50 mt-2">
                          {b.passengers?.map((p: any, pIdx: number) => (
                            <span 
                              key={pIdx}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-100 text-[10px] font-bold text-slate-700"
                            >
                              <Armchair className="w-3.5 h-3.5 text-slate-400" />
                              Koltuk {p.seatNo}: {p.firstName} {p.lastName}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-50 relative z-10">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 font-bold block">TOPLAM TUTAR</span>
                          <span className="text-lg font-black text-kiremit-700">
                            {b.totalAmount} <span className="text-xs font-bold">{b.currency}</span>
                          </span>
                        </div>


                        <Link href={`/bilet-sorgula?pnr=${b.pnr}&lastName=${encodeURIComponent(firstP?.lastName || '')}`}>
                          <Button className="px-4 py-2 rounded-xl text-xs font-bold shadow-md">
                            Detay / PDF İndir
                          </Button>
                        </Link>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
