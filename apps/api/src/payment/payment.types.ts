export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export type ProviderPaymentStatus = 'SUCCEEDED' | 'PENDING' | 'FAILED';
export type ProviderRefundStatus = 'REFUNDED' | 'FAILED';

export interface InitiatePaymentRequest {
  bookingId: string;
  amount: string;
  currency: string;
  idempotencyKey: string;
}

export interface InitiatePaymentResult {
  paymentId: string;
  status: ProviderPaymentStatus;
  redirectUrl?: string;
}

export interface VerifyPaymentResult {
  status: ProviderPaymentStatus;
}

export interface RefundPaymentResult {
  status: ProviderRefundStatus;
}

export interface PaymentProvider {
  initiate(input: InitiatePaymentRequest): Promise<InitiatePaymentResult>;
  verify(providerRef: string): Promise<VerifyPaymentResult>;
  refund(providerRef: string, amount: string): Promise<RefundPaymentResult>;
}
