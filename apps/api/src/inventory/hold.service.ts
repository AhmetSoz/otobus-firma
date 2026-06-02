import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../infra/prisma/prisma.service';
import { RedisService } from '../infra/redis/redis.service';
import { GenderRuleService, type PickGender, type SeatLite } from './gender-rule.service';

const HOLD_TTL_SECONDS = 600; // 10 dk

export interface SeatPick {
  no: string;
  gender: PickGender;
}

@Injectable()
export class HoldService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gender: GenderRuleService,
  ) {}

  /** Süresi dolmuş hold'ları serbest bırakır (lazy temizleme). */
  async releaseExpired(tripId: string): Promise<void> {
    const expired = await this.prisma.seatHold.findMany({
      where: { tripId, expiresAt: { lt: new Date() } },
    });
    if (expired.length === 0) return;
    const seatNos = expired.map((e) => e.seatNo);
    await this.prisma.$transaction([
      this.prisma.tripSeat.updateMany({
        where: { tripId, seatNo: { in: seatNos }, status: 'HELD' },
        data: { status: 'AVAILABLE', gender: 'EMPTY' },
      }),
      this.prisma.seatHold.deleteMany({ where: { id: { in: expired.map((e) => e.id) } } }),
    ]);
    await Promise.all(seatNos.map((no) => this.redis.del(`hold:${tripId}:${no}`)));
  }

  private async loadSeats(tripId: string): Promise<SeatLite[]> {
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        seats: { select: { seatNo: true, status: true, gender: true } },
        bus: { include: { busType: { include: { layout: { include: { seats: true } } } } } },
      },
    });
    if (!trip) throw new NotFoundException('Sefer bulunamadı');
    const layout = trip.bus.busType.layout.seats;
    return trip.seats.map((ts) => {
      const l = layout.find((x) => x.seatNo === ts.seatNo);
      return {
        seatNo: ts.seatNo,
        status: ts.status,
        gender: ts.gender,
        row: l?.row ?? 0,
        col: l?.col ?? 0,
      };
    });
  }

  /** Koltuk(ları) tut: Redis kilidi + cinsiyet kuralı + DB (AVAILABLE->HELD) tek transaction. */
  async hold(tripId: string, picks: SeatPick[]) {
    if (picks.length < 1 || picks.length > 4) {
      throw new BadRequestException('Tek seferde 1-4 koltuk seçilebilir');
    }
    await this.releaseExpired(tripId);

    const seats = await this.loadSeats(tripId);
    const byNo = new Map(seats.map((s) => [s.seatNo, s]));
    for (const p of picks) {
      const s = byNo.get(p.no);
      if (!s) throw new NotFoundException(`Koltuk ${p.no} bulunamadı`);
      if (s.status !== 'AVAILABLE') throw new ConflictException(`Koltuk ${p.no} müsait değil`);
    }

    // Cinsiyet kuralı
    this.gender.validateHold(seats, picks);

    // Redis dağıtık kilit (atomik grup; biri başarısızsa hepsini geri al)
    const token = randomBytes(12).toString('hex');
    const acquired: string[] = [];
    try {
      for (const p of picks) {
        const ok = await this.redis.set(
          `hold:${tripId}:${p.no}`,
          token,
          'EX',
          HOLD_TTL_SECONDS,
          'NX',
        );
        if (ok === null) throw new ConflictException(`Koltuk ${p.no} az önce tutuldu`);
        acquired.push(p.no);
      }

      // DB: koşullu güncelleme (AVAILABLE->HELD) + seat_holds (çift satış garantisi)
      const expiresAt = new Date(Date.now() + HOLD_TTL_SECONDS * 1000);
      await this.prisma.$transaction(async (tx) => {
        for (const p of picks) {
          const upd = await tx.tripSeat.updateMany({
            where: { tripId, seatNo: p.no, status: 'AVAILABLE' },
            data: { status: 'HELD', gender: p.gender === 'male' ? 'MALE' : 'FEMALE' },
          });
          if (upd.count !== 1) throw new ConflictException(`Koltuk ${p.no} müsait değil`);
        }
        await tx.seatHold.createMany({
          data: picks.map((p) => ({ tripId, seatNo: p.no, holdToken: token, expiresAt })),
        });
      });

      return { holdToken: token, expiresAt, seats: picks.map((p) => p.no) };
    } catch (e) {
      await Promise.all(acquired.map((no) => this.redis.del(`hold:${tripId}:${no}`)));
      throw e;
    }
  }

  /** Hold'u serbest bırak (token ile). */
  async release(token: string) {
    const holds = await this.prisma.seatHold.findMany({ where: { holdToken: token } });
    if (holds.length === 0) return { released: 0 };
    const tripId = holds[0]!.tripId;
    const seatNos = holds.map((h) => h.seatNo);
    await this.prisma.$transaction([
      this.prisma.tripSeat.updateMany({
        where: { tripId, seatNo: { in: seatNos }, status: 'HELD' },
        data: { status: 'AVAILABLE', gender: 'EMPTY' },
      }),
      this.prisma.seatHold.deleteMany({ where: { holdToken: token } }),
    ]);
    await Promise.all(seatNos.map((no) => this.redis.del(`hold:${tripId}:${no}`)));
    return { released: holds.length };
  }
}
