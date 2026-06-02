/**
 * @otobus/validators — paylaşılan Zod şemaları (§43.1).
 * Tek kaynak: Next.js formları (react-hook-form) + NestJS DTO doğrulaması (ZodValidationPipe)
 * aynı şemayı kullanır. Tipler z.infer ile türetilir; el ile tip yazılmaz.
 */
import { z } from 'zod';

export const genderSchema = z.enum(['male', 'female']);

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-AA-GG formatında olmalı');
const phone = z.string().regex(/^\+?[1-9]\d{7,14}$/, 'Geçerli bir telefon numarası girin');

/** Sefer arama kriterleri (nereden / nereye / tarih / yolcu). */
export const tripSearchSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  date: dateOnly,
  passengers: z.coerce.number().int().min(1).max(4).default(1),
  returnDate: dateOnly.optional(),
});
export type TripSearch = z.infer<typeof tripSearchSchema>;

/** Koltuk tutma (hold) isteği — en fazla 4 koltuk. */
export const holdRequestSchema = z.object({
  tripId: z.string().min(1),
  seats: z
    .array(
      z.object({
        no: z.string().min(1),
        gender: genderSchema,
      }),
    )
    .min(1)
    .max(4),
});
export type HoldRequest = z.infer<typeof holdRequestSchema>;

/** TCKN doğrulama (11 hane + resmi checksum). */
export function isValidTckn(value: string): boolean {
  if (!/^[1-9]\d{10}$/.test(value)) return false;
  const d = value.split('').map(Number);
  let oddSum = 0;
  let evenSum = 0;
  for (let i = 0; i < 9; i += 2) oddSum += d[i]!;
  for (let i = 1; i < 8; i += 2) evenSum += d[i]!;
  const c10 = (oddSum * 7 - evenSum + 100) % 10;
  if (c10 !== d[9]!) return false;
  let total = 0;
  for (let i = 0; i < 10; i += 1) total += d[i]!;
  return total % 10 === d[10]!;
}

export const tcknSchema = z.string().refine(isValidTckn, 'Geçersiz TCKN');

/** Yolcu bilgisi — TCKN veya pasaport zorunlu. */
export const passengerSchema = z
  .object({
    firstName: z.string().min(2).max(50),
    lastName: z.string().min(2).max(50),
    tckn: tcknSchema.optional(),
    passportNo: z.string().min(3).max(20).optional(),
    gender: genderSchema,
    phone,
    birthDate: dateOnly.optional(),
  })
  .refine((p) => Boolean(p.tckn) || Boolean(p.passportNo), {
    message: 'TCKN veya pasaport numarası gerekli',
    path: ['tckn'],
  });
export type Passenger = z.infer<typeof passengerSchema>;

/** Auth */
export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72),
  firstName: z.string().min(2).max(50),
  lastName: z.string().min(2).max(50),
  phone: phone.optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** Katalog - Şehir Oluşturma */
export const createCitySchema = z.object({
  name: z.string().min(2, 'Şehir adı en az 2 karakter olmalıdır').max(50),
  plateCode: z.coerce.number().int().min(1).max(81).optional(),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Geçersiz slug formatı (sadece küçük harf, rakam ve tire)'),
});
export type CreateCityInput = z.infer<typeof createCitySchema>;

/** Katalog - Terminal/Otogar Oluşturma */
export const createTerminalSchema = z.object({
  cityId: z.string().cuid('Geçersiz şehir ID\'si'),
  name: z.string().min(2, 'Terminal adı en az 2 karakter olmalıdır').max(100),
  code: z.string().min(3).max(10).optional(),
});
export type CreateTerminalInput = z.infer<typeof createTerminalSchema>;

/** Katalog - Hat (Route) Oluşturma */
export const createRouteStopSchema = z.object({
  terminalId: z.string().cuid('Geçersiz terminal ID\'si'),
  sequence: z.number().int().min(1),
  kmFromStart: z.number().int().min(0).optional(),
  minutesFromStart: z.number().int().min(0).optional(),
});

export const createRouteSchema = z.object({
  name: z.string().min(2, 'Hat adı en az 2 karakter olmalıdır').max(100),
  originCityId: z.string().cuid('Geçersiz çıkış şehri ID\'si'),
  destCityId: z.string().cuid('Geçersiz varış şehri ID\'si'),
  stops: z.array(createRouteStopSchema).min(2, 'En az 2 durak (başlangıç ve bitiş) olmalıdır'),
});
export type CreateRouteInput = z.infer<typeof createRouteSchema>;

/** Sefer (Trip) Oluşturma */
export const createTripSchema = z.object({
  routeId: z.string().cuid('Geçersiz hat ID\'si'),
  busId: z.string().cuid('Geçersiz otobüs ID\'si'),
  departureAt: z.string().datetime('Geçersiz kalkış tarihi formatı (ISO UTC olmalıdır)'),
  arrivalEstimateAt: z.string().datetime('Geçersiz tahmini varış tarihi formatı').optional(),
  basePrice: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Geçerli bir fiyat girin (ör. 450.00)'),
});
export type CreateTripInput = z.infer<typeof createTripSchema>;

/** Otobüs & Koltuk Şablonu Oluşturma */
export const createLayoutSeatSchema = z.object({
  seatNo: z.string().min(1, 'Koltuk numarası boş olamaz'),
  row: z.number().int().min(1),
  col: z.number().int().min(1),
  isAisle: z.boolean().default(false),
});

export const createSeatLayoutSchema = z.object({
  name: z.string().min(2, 'Şablon adı en az 2 karakter olmalıdır').max(100),
  type: z.enum(['L2P1', 'L2P2']),
  rows: z.number().int().min(1).optional(),
  seats: z.array(createLayoutSeatSchema).min(1, 'En az 1 koltuk tanımlanmalıdır'),
});
export type CreateSeatLayoutInput = z.infer<typeof createSeatLayoutSchema>;

export const createBusTypeSchema = z.object({
  name: z.string().min(2, 'Otobüs tipi adı en az 2 karakter olmalıdır').max(100),
  layoutId: z.string().cuid('Geçersiz şablon ID\'si'),
  features: z.array(z.string()).default([]),
});
export type CreateBusTypeInput = z.infer<typeof createBusTypeSchema>;

export const createBusSchema = z.object({
  plate: z.string().min(5, 'Geçersiz plaka').max(15).regex(/^[0-9]{2}[A-Z\s]{1,3}[0-9]{2,4}$/i, 'Geçersiz plaka formatı (ör. 34ABC123)'),
  busTypeId: z.string().cuid('Geçersiz otobüs tipi ID\'si'),
  active: z.boolean().default(true),
});
export type CreateBusInput = z.infer<typeof createBusSchema>;

/** Rezervasyon — Yolcu (koltuk no ile) */
export const bookingPassengerSchema = z
  .object({
    seatNo: z.string().min(1),
    firstName: z.string().min(2).max(50),
    lastName: z.string().min(2).max(50),
    tckn: tcknSchema.optional(),
    passportNo: z.string().min(3).max(20).optional(),
    gender: genderSchema,
    birthDate: dateOnly.optional(),
  })
  .refine((p) => Boolean(p.tckn) || Boolean(p.passportNo), {
    message: 'TCKN veya pasaport numarası gerekli',
    path: ['tckn'],
  });
export type BookingPassengerInput = z.infer<typeof bookingPassengerSchema>;

/** Rezervasyon oluşturma (hold token + yolcular) */
export const createBookingSchema = z.object({
  holdToken: z.string().min(1),
  contactEmail: z.string().email().optional(),
  contactPhone: phone.optional(),
  passengers: z.array(bookingPassengerSchema).min(1).max(4),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

/** Odeme baslatma (Faz 3A: provider stub/adapter arkasinda) */
export const initiatePaymentSchema = z.object({
  bookingId: z.string().cuid('Gecersiz rezervasyon ID'),
});
export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;

/** Bilet sorgulama */
export const ticketQuerySchema = z.object({
  pnr: z.string().min(4).max(10),
  lastName: z.string().min(2),
});
export type TicketQueryInput = z.infer<typeof ticketQuerySchema>;

/** Rezervasyon/Bilet iptal etme */
export const cancelBookingSchema = z.object({
  pnr: z.string().min(4).max(10),
  lastName: z.string().min(2),
});
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;


