import { randomUUID } from 'crypto';
import type {
  InitiatePaymentRequest,
  InitiatePaymentResult,
  PaymentProvider,
  RefundPaymentResult,
  VerifyPaymentResult,
} from './payment.types';

/**
 * Hesap gerektirmeyen test odeme saglayicisi.
 * Gercek iyzico entegrasyonu ayni PaymentProvider portunu uygulayacak.
 */
export class StubPaymentProvider implements PaymentProvider {
  async initiate(_input: InitiatePaymentRequest): Promise<InitiatePaymentResult> {
    return {
      paymentId: `stub_${randomUUID()}`,
      status: 'SUCCEEDED',
    };
  }

  async verify(_providerRef: string): Promise<VerifyPaymentResult> {
    return { status: 'SUCCEEDED' };
  }

  async refund(_providerRef: string, _amount: string): Promise<RefundPaymentResult> {
    return { status: 'REFUNDED' };
  }
}
