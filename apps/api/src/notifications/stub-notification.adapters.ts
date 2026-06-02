import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../infra/prisma/prisma.service';
import type { MailPort, SendMailInput, SmsPort, SendSmsInput } from './notification.ports';

@Injectable()
export class StubMailAdapter implements MailPort {
  private readonly logger = new Logger(StubMailAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async sendMail(input: SendMailInput): Promise<boolean> {
    this.logger.log(`[StubMailAdapter] E-posta gönderiliyor: To=${input.to}, Subject="${input.subject}", Body="${input.body}"`);
    try {
      await this.prisma.notificationLog.create({
        data: {
          bookingId: input.bookingId || null,
          type: 'email',
          recipient: input.to,
          subject: input.subject,
          body: input.body,
          status: 'sent',
        },
      });
      return true;
    } catch (error) {
      this.logger.error('Failed to log notification', error);
      return false;
    }
  }
}

@Injectable()
export class StubSmsAdapter implements SmsPort {
  private readonly logger = new Logger(StubSmsAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async sendSms(input: SendSmsInput): Promise<boolean> {
    this.logger.log(`[StubSmsAdapter] SMS gönderiliyor: To=${input.to}, Body="${input.body}"`);
    try {
      await this.prisma.notificationLog.create({
        data: {
          bookingId: input.bookingId || null,
          type: 'sms',
          recipient: input.to,
          body: input.body,
          status: 'sent',
        },
      });
      return true;
    } catch (error) {
      this.logger.error('Failed to log notification', error);
      return false;
    }
  }
}
