/**
 * Görsel kaynakları — TEK YERDEN yönetilir, kolay değiştirilir.
 * GERÇEK fotoğraflar (Unsplash) — her biri içerik olarak gözle doğrulandı.
 * Firma kendi profesyonel çekimlerini koymak isterse: yalnız aşağıdaki ID/URL'leri değiştir.
 */
const ux = (id: string, w: number, h?: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=80`;

export interface Destination {
  slug: string;
  name: string;
  /** Kart altında küçük açıklama */
  note: string;
  img: string;
}

export const IMAGES = {
  /** Alacakaranlıkta farları yanan şehirlerarası otobüs + dağlar — uzun yol hissi */
  hero: ux('1544620347-c4fd4a3d5957', 1920, 1280),
  /** Sultanahmet, pembe gün batımı — köklü/Anadolu hikâye şeridi */
  heritage: ux('1527838832700-5059252407fa', 1200, 1400),
  destinations: [
    { slug: 'istanbul', name: 'İstanbul', note: 'Boğazın iki yakası', img: ux('1524231757912-21f4fe3a7200', 800, 1000) },
    { slug: 'ankara', name: 'Ankara', note: 'Başkentin kalbi', img: ux('1728113278031-30d24597673d', 800, 1000) },
    { slug: 'trabzon', name: 'Trabzon', note: 'Yeşilin başkenti', img: ux('1690912887220-817575eccc4b', 800, 1000) },
    { slug: 'kapadokya', name: 'Nevşehir', note: 'Peri bacaları', img: ux('1641128324972-af3212f0f6bd', 800, 1000) },
  ] as Destination[],
};
