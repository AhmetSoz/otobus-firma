import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../infra/prisma/prisma.service';
import type { InvoicePort, CreateInvoiceInput } from './invoicing.ports';

@Injectable()
export class StubInvoicingAdapter implements InvoicePort {
  private readonly logger = new Logger(StubInvoicingAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async createInvoice(input: CreateInvoiceInput): Promise<{ success: boolean; invoiceId?: string; error?: string }> {
    this.logger.log(`[StubInvoicingAdapter] e-Arşiv fatura oluşturuluyor: BookingId=${input.bookingId}, Amount=${input.amount}`);
    
    try {
      const refNo = `EARSIV-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      
      await this.prisma.invoice.create({
        data: {
          bookingId: input.bookingId,
          refNo,
          amount: input.amount,
          status: 'issued',
        },
      });

      return { success: true, invoiceId: refNo };
    } catch (error: any) {
      this.logger.error('Failed to create stub invoice', error);
      return { success: false, error: error.message };
    }
  }
}
