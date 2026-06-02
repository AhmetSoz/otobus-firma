export const MAIL_PORT = Symbol('MAIL_PORT');
export const SMS_PORT = Symbol('SMS_PORT');

export interface SendMailInput {
  to: string;
  subject: string;
  body: string;
  bookingId?: string;
}

export interface MailPort {
  sendMail(input: SendMailInput): Promise<boolean>;
}

export interface SendSmsInput {
  to: string;
  body: string;
  bookingId?: string;
}

export interface SmsPort {
  sendSms(input: SendSmsInput): Promise<boolean>;
}
