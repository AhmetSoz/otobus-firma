import { Module } from '@nestjs/common';
import { PrismaModule } from '../infra/prisma/prisma.module';
import { INVOICE_PORT } from './invoicing.ports';
import { StubInvoicingAdapter } from './stub-invoicing.adapter';

@Module({
  imports: [PrismaModule],
  providers: [
    StubInvoicingAdapter,
    {
      provide: INVOICE_PORT,
      useClass: StubInvoicingAdapter,
    },
  ],
  exports: [INVOICE_PORT],
})
export class InvoicingModule {}
