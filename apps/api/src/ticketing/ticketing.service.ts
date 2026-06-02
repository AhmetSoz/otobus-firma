import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as QRCode from 'qrcode';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../infra/prisma/prisma.service';

@Injectable()
export class TicketingService {
  private readonly storagePath = path.join(process.cwd(), 'storage', 'tickets');

  constructor(private readonly prisma: PrismaService) {
    if (!fs.existsSync(this.storagePath)) {
      fs.mkdirSync(this.storagePath, { recursive: true });
    }
  }

  async getTicketPdfStream(pnr: string, lastName: string): Promise<string> {
    const booking = await this.prisma.booking.findUnique({
      where: { pnr },
      include: {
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

    if (!booking) {
      throw new NotFoundException('Rezervasyon bulunamadı');
    }

    const matches = booking.passengers.some(
      (p) => p.lastName.toLowerCase() === lastName.toLowerCase(),
    );
    if (!matches) {
      throw new BadRequestException('Rezervasyon bilgileri uyuşmuyor');
    }

    if (booking.status !== 'TICKETED') {
      throw new BadRequestException('Bu rezervasyon henüz biletlenmemiş');
    }

    const filePath = path.join(this.storagePath, `${pnr}.pdf`);

    // Eğer PDF zaten üretilmişse, doğrudan dosya yolunu dön
    if (fs.existsSync(filePath)) {
      return filePath;
    }

    // PDF yoksa sıfırdan üret
    await this.generatePdf(booking, filePath);
    return filePath;
  }

  private async generatePdf(booking: any, filePath: string): Promise<void> {
    // QR kodu Promise'tan ÖNCE üret ki executor senkron kalsın (no-async-promise-executor).
    let qrBuffer: Buffer | null = null;
    try {
      const lastName = booking.passengers?.[0]?.lastName ?? '';
      const qrUrl = `http://localhost:3000/bilet-sorgula?pnr=${booking.pnr}&lastName=${lastName}`;
      qrBuffer = await QRCode.toBuffer(qrUrl, { margin: 1, width: 100 });
    } catch (err) {
      console.error('QR code generation failed', err);
    }

    return new Promise<void>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // Başlık & Logo
      doc.fillColor('#1d4ed8').fontSize(24).text('OTOBÜS PLATFORMU', { align: 'center' });
      doc.fillColor('#4b5563').fontSize(10).text('Ali Osman Ulusoy Standartlarında Konforlu Seyahat', { align: 'center' });
      doc.moveDown(2);

      // Çizgi çek
      doc.moveTo(50, 110).lineTo(545, 110).stroke('#e5e7eb');
      doc.moveDown(1.5);

      // PNR & Detay Başlığı
      doc.fillColor('#1f2937').fontSize(16).text('E-BİLET DETAYI', { underline: true });
      doc.moveDown(1);

      doc.fontSize(12).fillColor('#374151');
      doc.text(`PNR Kodu: ${booking.pnr}`, { bold: true } as any);
      doc.text(`Kanal: ${booking.channel}`);
      doc.text(`Tutar: ${booking.totalAmount} ${booking.currency}`);
      doc.text(`Tarih: ${new Date(booking.createdAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}`);
      doc.moveDown(1.5);

      const firstPassenger = booking.passengers[0];
      if (firstPassenger) {
        const trip = firstPassenger.trip;
        doc.fontSize(14).fillColor('#1f2937').text('Sefer Bilgileri', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(11).fillColor('#374151');
        doc.text(`Güzergah: ${trip.route.originCity.name} -> ${trip.route.destCity.name}`);
        doc.text(`Kalkış Zamanı: ${new Date(trip.departureAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })} (TR saati)`);
        doc.moveDown(1.5);
      }

      // Yolcular
      doc.fontSize(14).fillColor('#1f2937').text('Yolcu & Koltuk Bilgileri', { underline: true });
      doc.moveDown(0.5);

      for (const p of booking.passengers) {
        doc.fontSize(11).fillColor('#374151');
        doc.text(`Koltuk No: ${p.seatNo} | ${p.firstName} ${p.lastName} | TCKN: ${p.tckn || p.passportNo || 'Girilmemiş'} | Cinsiyet: ${p.gender}`);
        doc.moveDown(0.5);
      }

      // QR Kod (yukarıda üretildi, senkron yerleştir)
      if (qrBuffer) {
        doc.image(qrBuffer, 445, 120, { width: 100 });
      }

      // Kurallar ve Açıklama
      doc.moveDown(2);
      doc.fontSize(10).fillColor('#9ca3af');
      doc.text('Açıklamalar:', { bold: true } as any);
      doc.text('1. Sefer kalkış saatine 6 saat veya daha az kala bilet iptali ve iadesi yapılamaz.');
      doc.text('2. Lütfen kalkış saatinden 30 dakika önce otogarda hazır bulununuz.');
      doc.text('3. Bu e-bilet yasal mevzuata uygun olarak düzenlenmiştir.');

      doc.end();

      writeStream.on('finish', () => resolve());
      writeStream.on('error', (err) => reject(err));
    });
  }
}
