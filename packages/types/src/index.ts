/**
 * @otobus/types — Prisma'dan bağımsız, frontend + backend ortak alan tipleri.
 * Prisma'nın ürettiği tipler buraya KOPYALANMAZ; bunlar API sözleşmesi/yardımcı tiplerdir.
 */

export type Channel = 'web' | 'office' | 'agency';
export type Gender = 'male' | 'female';
export type SeatStatus = 'available' | 'held' | 'sold' | 'blocked' | 'released';

/** Koltuk haritasında bir koltuğun seçilebilir cinsiyeti (cinsiyet kuralı sonucu). */
export type AllowedGender = 'any' | 'male' | 'female';

export type BookingStatus =
  | 'draft'
  | 'pending_payment'
  | 'paid'
  | 'ticketed'
  | 'changed'
  | 'cancelled'
  | 'refunded'
  | 'expired';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** RFC 7807 problem+json hata gövdesi (API standardı). */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  [key: string]: unknown;
}
