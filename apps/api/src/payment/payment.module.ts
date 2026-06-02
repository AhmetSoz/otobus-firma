import { Module } from '@nestjs/common';
import { BookingModule } from '../booking/booking.module';
import { IdempotencyInterceptor } from '../common/idempotency.interceptor';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { PAYMENT_PROVIDER } from './payment.types';
import { StubPaymentProvider } from './stub-payment.provider';

@Module({
  imports: [BookingModule],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    IdempotencyInterceptor,
    {
      provide: PAYMENT_PROVIDER,
      useClass: StubPaymentProvider,
    },
  ],
  exports: [PaymentService],
})
export class PaymentModule {}
