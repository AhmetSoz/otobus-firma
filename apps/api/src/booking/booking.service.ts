import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomInt } from 'crypto';
import type { CreateBookingInput } from '@otobus/validators';
import { PrismaService } from '../infra/prisma/prisma.service';
import { RedisService } from '../infra/redis/redis.service';

const PNR_ALPHABET = 'ABCDEFGHJKLMNPRSTUVYZ23456789'; // belirsizler (O,0,I,1) yok

@Injectable()
export class BookingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private async generatePnr(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      let pnr = '';
      for (let i = 0; i < 6; i += 1) pnr += PNR_ALPHABET[randomInt(PNR_ALPHABET.length)];
      const exists = await this.prisma.booking.findUnique({ where: { pnr } });
      if (!exists) return pnr;
    }
    throw new ConflictException('PNR üretilemedi, tekrar deneyin');
  }

  /** Hold + yolcu bilgileriyle rezervasyon oluştur (status PENDING_PAYMENT). Koltuklar HELD kalır. */
  async create(input: CreateBookingInput) {
    const holds = await this.prisma.seatHold.findMany({ where: { holdToken: input.holdToken } });
    if (holds.length === 0) {
      throw new NotFoundException('Geçersiz veya süresi dolmuş koltuk tutma');
    }
    if (holds.some((h) => h.expiresAt < new Date())) {
      throw new ConflictException('Koltuk tutma süresi doldu, lütfen tekrar seçin');
    }
    const tripId = holds[0]!.tripId;
    const heldSeatNos = new Set(holds.map((h) => h.seatNo));

    const paxSeatNos = input.passengers.map((p) => p.seatNo);
    const matches =
      paxSeatNos.length === heldSeatNos.size && paxSeatNos.every((no) => heldSeatNos.has(no));
    if (!matches) {
      throw new BadRequestException('Yolcu koltukları tutulan koltuklarla eşleşmiyor');
    }

    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
      include: { seats: { select: { seatNo: true, gender: true, status: true } } },
    });
    if (!trip) throw new NotFoundException('Sefer bulunamadı');

    // Cinsiyet, hold'daki koltuk cinsiyetiyle uyuşmalı
    for (const p of input.passengers) {
      const seat = trip.seats.find((s) => s.seatNo === p.seatNo);
      if (!seat || seat.status !== 'HELD') {
        throw new ConflictException(`Koltuk ${p.seatNo} artık tutulmuyor`);
      }
      const pg = p.gender === 'male' ? 'MALE' : 'FEMALE';
      if (seat.gender !== pg) {
        throw new ConflictException(`Koltuk ${p.seatNo} cinsiyeti seçimle uyuşmuyor`);
      }
    }

    const unit = Number(trip.basePrice);
    const total = (unit * input.passengers.length).toFixed(2);
    const pnr = await this.generatePnr();

    const booking = await this.prisma.$transaction(async (tx) => {
      const b = await tx.booking.create({
        data: {
          pnr,
          channel: 'WEB',
          status: 'PENDING_PAYMENT',
          totalAmount: total,
          currency: trip.currency,
        },
      });
      for (const p of input.passengers) {
        const bp = await tx.bookingPassenger.create({
          data: {
            bookingId: b.id,
            tripId,
            seatNo: p.seatNo,
            firstName: p.firstName,
            lastName: p.lastName,
            tckn: p.tckn ?? null,
            passportNo: p.passportNo ?? null,
            gender: p.gender === 'male' ? 'MALE' : 'FEMALE',
            phone: input.contactPhone ?? null,
            birthDate: p.birthDate ? new Date(p.birthDate) : null,
          },
        });
        await tx.tripSeat.update({
          where: { tripId_seatNo: { tripId, seatNo: p.seatNo } },
          data: { passengerId: bp.id },
        });
      }
      return b;
    });

    return {
      pnr: booking.pnr,
      bookingId: booking.id,
      status: booking.status,
      totalAmount: booking.totalAmount,
      currency: booking.currency,
    };
  }

  /**
   * Rezervasyonu onayla — ödeme YERİNE geçici stub (gerçek iyzico Faz 3).
   * Koltukları HELD->SOLD finalize eder (transaction), hold'ları temizler.
   */
  async finalizeByBookingId(bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { passengers: { select: { tripId: true, seatNo: true } } },
    });
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadı');
    if (booking.status === 'TICKETED') return { pnr: booking.pnr, status: booking.status };
    if (booking.status !== 'PENDING_PAYMENT') {
      throw new ConflictException('Bu rezervasyon onaylanamaz');
    }
    if (booking.passengers.length === 0) throw new ConflictException('Rezervasyonda yolcu yok');
    const tripId = booking.passengers[0]!.tripId;
    const seatNos = booking.passengers.map((p) => p.seatNo);

    await this.prisma.$transaction(async (tx) => {
      for (const no of seatNos) {
        const upd = await tx.tripSeat.updateMany({
          where: { tripId, seatNo: no, status: 'HELD' },
          data: { status: 'SOLD' },
        });
        if (upd.count !== 1) {
          throw new ConflictException(`Koltuk ${no} artık tutulmuyor (süre dolmuş olabilir)`);
        }
      }
      await tx.seatHold.deleteMany({ where: { tripId, seatNo: { in: seatNos } } });
      await tx.booking.update({ where: { id: booking.id }, data: { status: 'TICKETED' } });
      await tx.outbox.create({
        data: {
          type: 'TICKET_ISSUED',
          payload: { pnr: booking.pnr },
        },
      });
    });

    await Promise.all(seatNos.map((no) => this.redis.del(`hold:${tripId}:${no}`)));
    return { pnr: booking.pnr, status: 'TICKETED' };
  }

  async confirm(pnr: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { pnr },
      select: { id: true },
    });
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadi');
    return this.finalizeByBookingId(booking.id);
  }

  /** PNR + soyad ile bilet sorgulama. */
  async findByPnr(pnr: string, lastName: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { pnr },
      include: {
        passengers: {
          include: {
            trip: { include: { route: { include: { originCity: true, destCity: true } } } },
          },
        },
      },
    });
    if (
      !booking ||
      !booking.passengers.some((p) => p.lastName.toLocaleLowerCase('tr-TR') === lastName.toLocaleLowerCase('tr-TR'))
    ) {
      throw new NotFoundException('Bilet bulunamadı');
    }
    const first = booking.passengers[0]!;
    return {
      pnr: booking.pnr,
      status: booking.status,
      totalAmount: booking.totalAmount,
      currency: booking.currency,
      trip: {
        departureAt: first.trip.departureAt,
        origin: first.trip.route.originCity.name,
        dest: first.trip.route.destCity.name,
      },
      passengers: booking.passengers.map((p) => ({
        seatNo: p.seatNo,
        firstName: p.firstName,
        lastName: p.lastName,
        gender: p.gender,
      })),
    };
  }

  /** Giriş yapmış kullanıcının biletlerini getir. */
  async getUserBookings(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        passengers: {
          include: {
            trip: {
              include: {
                route: {
                  include: {
                    originCity: true,
                    destCity: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** PNR + soyad ile bilet iptal etme. */
  async cancel(pnr: string, lastName: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { pnr },
      include: {
        passengers: {
          include: {
            trip: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Rezervasyon bulunamadı');
    }

    const matches = booking.passengers.some(
      (p) => p.lastName.toLocaleLowerCase('tr-TR') === lastName.toLocaleLowerCase('tr-TR'),
    );
    if (!matches) {
      throw new BadRequestException('Rezervasyon bilgileri uyuşmuyor');
    }

    if (booking.status === 'CANCELLED' || booking.status === 'REFUNDED') {
      throw new ConflictException('Bu rezervasyon zaten iptal edilmiş');
    }

    if (booking.status !== 'TICKETED' && booking.status !== 'PAID') {
      throw new ConflictException('Bu rezervasyon iptal edilemez durumdadır');
    }

    const firstPassenger = booking.passengers[0];
    if (!firstPassenger) {
      throw new ConflictException('Rezervasyona ait yolcu kaydı bulunamadı');
    }

    const trip = firstPassenger.trip;
    const timeDiffMs = new Date(trip.departureAt).getTime() - Date.now();
    const hoursDiff = timeDiffMs / (1000 * 60 * 60);

    if (hoursDiff <= 6) {
      throw new ConflictException('Sefer kalkışına 6 saat veya daha az kala bilet iptal edilemez.');
    }

    const seatNos = booking.passengers.map((p) => p.seatNo);
    const tripId = trip.id;

    await this.prisma.$transaction(async (tx) => {
      // 1. Booking durumunu güncelle
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'CANCELLED' },
      });

      // 2. Ödemeleri refund yap
      await tx.payment.updateMany({
        where: { bookingId: booking.id },
        data: { status: 'REFUNDED' },
      });

      // 3. Koltukları serbest bırak
      for (const no of seatNos) {
        await tx.tripSeat.update({
          where: { tripId_seatNo: { tripId, seatNo: no } },
          data: {
            status: 'AVAILABLE',
            gender: 'EMPTY',
            passengerId: null,
          },
        });
      }
    });

    return { success: true, message: 'Rezervasyon başarıyla iptal edildi ve koltuklar serbest bırakıldı.' };
  }
}
