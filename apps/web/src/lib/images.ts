/**
 * Görsel kaynakları — TEK YERDEN yönetilir, kolay değiştirilir.
 * Şimdilik profesyonel stok placeholder (picsum — her zaman yüklenir).
 * TODO: gerçek otobüs / şehir / konfor fotoğraflarıyla değiştir (Unsplash veya firma görselleri).
 *       Sadece aşağıdaki URL'leri değiştirmen yeterli.
 */
const px = (seed: string, w: number, h: number) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

export interface Destination {
  slug: string;
  name: string;
  img: string;
}

export const IMAGES = {
  hero: px('anadolu-yol-otobus', 1600, 1000),
  comfort: px('otobus-ic-konfor', 1000, 800),
  destinations: [
    { slug: 'istanbul', name: 'İstanbul', img: px('istanbul-bogaz', 800, 1000) },
    { slug: 'ankara', name: 'Ankara', img: px('ankara-kale', 800, 1000) },
    { slug: 'trabzon', name: 'Trabzon', img: px('trabzon-yayla', 800, 1000) },
    { slug: 'kapadokya', name: 'Nevşehir', img: px('kapadokya-balon', 800, 1000) },
  ] as Destination[],
};
