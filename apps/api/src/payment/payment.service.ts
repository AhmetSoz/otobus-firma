import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PaymentStatus } from '@otobus/db';
import { PrismaService } from '../infra/prisma/prisma.service';
import { BookingService } from '../booking/booking.service';
import {
  PAYMENT_PROVIDER,
  type PaymentProvider,
  type ProviderPaymentStatus,
} from './payment.types';

function mapProviderStatus(status: ProviderPaymentStatus): PaymentStatus {
  if (status === 'SUCCEEDED') return 'CAPTURED';
  if (status === 'PENDING') return 'THREEDS_PENDING';
  return 'FAILED';
}

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bookingService: BookingService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async initiate(bookingId: string, idempotencyKey: string) {
    if (!idempotencyKey) {
      throw new BadRequestException('Idempotency-Key basligi zorunludur');
    }

    const existingPayment = await this.prisma.payment.findUnique({
      where: { idempotencyKey },
      include: { booking: true },
    });
    if (existingPayment) {
      if (existingPayment.bookingId !== bookingId) {
        throw new ConflictException('Idempotency-Key farkli bir rezervasyon icin kullanilmis');
      }
      return {
        paymentId: existingPayment.id,
        providerRef: existingPayment.providerRef,
        bookingId,
        pnr: existingPayment.booking.pnr,
        status: existingPayment.booking.status,
      };
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        pnr: true,
        status: true,
        totalAmount: true,
        currency: true,
      },
    });
    if (!booking) throw new NotFoundException('Rezervasyon bulunamadi');
    if (booking.status === 'TICKETED') {
      return { bookingId, pnr: booking.pnr, status: booking.status };
    }
    if (booking.status !== 'PENDING_PAYMENT') {
      throw new ConflictException('Bu rezervasyon odeme baslatmaya uygun degil');
    }

    const amount = booking.totalAmount.toString();
    const result = await this.provider.initiate({
      bookingId,
      amount,
      currency: booking.currency,
      idempotencyKey,
    });
    const paymentStatus = mapProviderStatus(result.status);

    await this.prisma.payment.create({
      data: {
        bookingId,
        provider: 'stub',
        providerRef: result.paymentId,
        amount,
        status: paymentStatus,
        idempotencyKey,
      },
    });

    if (result.status !== 'SUCCEEDED') {
      return {
        bookingId,
        pnr: booking.pnr,
        paymentId: result.paymentId,
        status: paymentStatus,
        redirectUrl: result.redirectUrl,
      };
    }

    const finalized = await this.bookingService.finalizeByBookingId(bookingId);
    return {
      bookingId,
      pnr: finalized.pnr,
      paymentId: result.paymentId,
      status: finalized.status,
    };
  }
}
