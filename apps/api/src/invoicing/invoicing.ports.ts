export const INVOICE_PORT = Symbol('INVOICE_PORT');

export interface CreateInvoiceInput {
  bookingId: string;
  amount: string;
  pnr: string;
  passengers: {
    firstName: string;
    lastName: string;
  }[];
}

export interface InvoicePort {
  createInvoice(input: CreateInvoiceInput): Promise<{ success: boolean; invoiceId?: string; error?: string }>;
}
