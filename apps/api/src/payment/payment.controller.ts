import { Body, Controller, Headers, Post, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  initiatePaymentSchema,
  type InitiatePaymentInput,
} from '@otobus/validators';
import { IdempotencyInterceptor } from '../common/idempotency.interceptor';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PaymentService } from './payment.service';

@ApiTags('payments')
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('initiate')
  @UseInterceptors(IdempotencyInterceptor)
  @UsePipes(new ZodValidationPipe(initiatePaymentSchema))
  async initiate(
    @Body() body: InitiatePaymentInput,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.paymentService.initiate(body.bookingId, idempotencyKey ?? '');
  }
}
