import { Injectable, Logger, Inject } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../infra/prisma/prisma.service';
import { TicketingService } from '../ticketing/ticketing.service';
import { MAIL_PORT, SMS_PORT, type MailPort, type SmsPort } from '../notifications/notification.ports';
import { UETDS_PORT, type UetdsPort } from '../uetds/uetds.ports';
import { INVOICE_PORT, type InvoicePort } from '../invoicing/invoicing.ports';

@Injectable()
export class OutboxWorker {
  private readonly logger = new Logger(OutboxWorker.name);
  private isProcessing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly ticketingService: TicketingService,
    @Inject(MAIL_PORT) private readonly mailPort: MailPort,
    @Inject(SMS_PORT) private readonly smsPort: SmsPort,
    @Inject(UETDS_PORT) private readonly uetdsPort: UetdsPort,
    @Inject(INVOICE_PORT) private readonly invoicePort: InvoicePort,
  ) {}

  @Cron(CronExpression.EVERY_5_SECONDS)
  async handleOutboxJobs() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      const now = new Date();
      const events = await this.prisma.outbox.findMany({
        where: {
          status: { in: ['PENDING', 'FAILED'] },
          attempts: { lt: 5 },
          availableAt: { lte: now },
        },
        orderBy: { createdAt: 'asc' },
        take: 10,
      });

      if (events.length === 0) {
        this.isProcessing = false;
        return;
      }

      this.logger.log(`Found ${events.length} outbox events to process.`);

      for (const event of events) {
        // Mark as processing
        await this.prisma.outbox.update({
          where: { id: event.id },
          data: { status: 'PROCESSING' },
        });

        try {
          if (event.type === 'TICKET_ISSUED') {
            await this.processTicketIssued(event.payload);
          } else {
            throw new Error(`Bilinmeyen outbox event tipi: ${event.type}`);
          }

          // Mark as sent
          await this.prisma.outbox.update({
            where: { id: event.id },
            data: {
              status: 'SENT',
              processedAt: new Date(),
            },
          });
          this.logger.log(`Outbox event ${event.id} processed successfully.`);
        } catch (err: any) {
          const nextAttempt = event.attempts + 1;
          const status = nextAttempt >= 5 ? 'DEAD' : 'FAILED';
          const backoffMs = nextAttempt * 10000; // Exponential backoff: 10s, 20s, 30s, 40s...
          
          await this.prisma.outbox.update({
            where: { id: event.id },
            data: {
              status,
              attempts: nextAttempt,
              lastError: err.message || 'Bilinmeyen hata',
              availableAt: new Date(Date.now() + backoffMs),
            },
          });
          this.logger.error(`Failed to process outbox event ${event.id}. Rescheduled as ${status}. Error: ${err.message}`);
        }
      }
    } catch (err: any) {
      this.logger.error('Error in outbox worker loop', err);
    } finally {
      this.isProcessing = false;
    }
  }

  private async processTicketIssued(payload: any) {
    const { pnr } = payload;
    if (!pnr) throw new Error('Payload icerisinde PNR kodu bulunamadi');

    const booking = await this.prisma.booking.findUnique({
      where: { pnr },
      include: {
        user: true,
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
    });

    if (!booking) throw new Error(`PNR ${pnr} ile rezervasyon bulunamadi`);
    if (booking.passengers.length === 0) throw new Error(`Rezervasyonda yolcu bulunamadi`);

    const firstPassenger = booking.passengers[0]!;
    const trip = firstPassenger.trip;

    // 1. Generate PDF (Will cache/store locally)
    await this.ticketingService.getTicketPdfStream(booking.pnr, firstPassenger.lastName);

    // 2. Report to U-ETDS (Ministry)
    await this.uetdsPort.reportTrip({
      tripId: trip.id,
      pnr: booking.pnr,
      passengers: booking.passengers.map(p => ({
        firstName: p.firstName,
        lastName: p.lastName,
        tckn: p.tckn || undefined,
        passportNo: p.passportNo || undefined,
        gender: p.gender,
        seatNo: p.seatNo,
      })),
    });

    // 3. Create e-Arşiv Invoice
    await this.invoicePort.createInvoice({
      bookingId: booking.id,
      amount: booking.totalAmount.toString(),
      pnr: booking.pnr,
      passengers: booking.passengers.map(p => ({
        firstName: p.firstName,
        lastName: p.lastName,
      })),
    });

    // 4. Send SMS notification
    const recipientPhone = firstPassenger.phone || '+905555555555';
    const originName = trip.route.originCity.name;
    const destName = trip.route.destCity.name;
    const departureTime = new Date(trip.departureAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
    
    const smsText = `Sayin ${firstPassenger.firstName} ${firstPassenger.lastName}, biletiniz hazirdir. PNR: ${booking.pnr}. Sefer: ${originName} -> ${destName} Kalkis: ${departureTime}. Iyi yolculuklar dileriz.`;
    await this.smsPort.sendSms({
      to: recipientPhone,
      body: smsText,
      bookingId: booking.id,
    });

    // 5. Send Mail notification
    const recipientEmail = booking.user?.email || 'test-yolcu@otobusfirma.com';
    const emailSubject = `Otobus Biletiniz Hazir! PNR: ${booking.pnr}`;
    const emailBody = `Sayin ${firstPassenger.firstName} ${firstPassenger.lastName},\n\nBiletiniz basariyla olusturulmustur.\nPNR Kodu: ${booking.pnr}\nKalkis: ${departureTime}\nKoltuk No: ${booking.passengers.map(p => p.seatNo).join(', ')}\n\nBiletinizi ekteki adresten sorgulayabilirsiniz: http://localhost:3000/bilet-sorgula?pnr=${booking.pnr}&lastName=${firstPassenger.lastName}\n\nIyi yolculuklar dileriz.`;
    
    await this.mailPort.sendMail({
      to: recipientEmail,
      subject: emailSubject,
      body: emailBody,
      bookingId: booking.id,
    });
  }
}
