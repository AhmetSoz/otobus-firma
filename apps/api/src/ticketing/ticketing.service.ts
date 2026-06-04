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
      (p) => p.lastName.toLocaleLowerCase('tr-TR') === lastName.toLocaleLowerCase('tr-TR'),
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
      const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';
      const qrUrl = `${baseUrl}/bilet-sorgula?pnr=${booking.pnr}&lastName=${encodeURIComponent(lastName)}`;
      qrBuffer = await QRCode.toBuffer(qrUrl, { margin: 1, width: 100 });
    } catch (err) {
      console.error('QR code generation failed', err);
    }

    return new Promise<void>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // Register custom fonts supporting Turkish characters
      let regularFontPath = path.join(__dirname, '..', '..', 'src', 'assets', 'fonts', 'Roboto-Regular.ttf');
      let boldFontPath = path.join(__dirname, '..', '..', 'src', 'assets', 'fonts', 'Roboto-Bold.ttf');

      if (!fs.existsSync(regularFontPath)) {
        regularFontPath = path.join(process.cwd(), 'src', 'assets', 'fonts', 'Roboto-Regular.ttf');
        boldFontPath = path.join(process.cwd(), 'src', 'assets', 'fonts', 'Roboto-Bold.ttf');
      }

      doc.registerFont('Roboto', regularFontPath);
      doc.registerFont('Roboto-Bold', boldFontPath);

      // Start rendering with custom font
      doc.font('Roboto');

      // --- Premium Header Band ---
      // Kiremit color: #c2410c
      doc.rect(0, 0, 595, 100).fill('#c2410c');

      // White header text
      doc.fillColor('#ffffff').fontSize(24).font('Roboto-Bold').text('OTOBÜS SEYAHAT', 50, 30);
      doc.fillColor('#fbe3d6').fontSize(10).font('Roboto').text('Konforlu ve Güvenli Şehirlerarası Seyahat', 50, 60);

      // --- Right Column Cards: PNR & QR Code ---
      // PNR Box (X=415, Y=130 to Y=210)
      doc.roundedRect(415, 130, 130, 80, 8).stroke('#fbe3d6');
      doc.fillColor('#9a3412').fontSize(9).font('Roboto-Bold').text('PNR KODU', 415, 140, { width: 130, align: 'center' });
      doc.fillColor('#c2410c').fontSize(18).font('Roboto-Bold').text(booking.pnr, 415, 155, { width: 130, align: 'center' });
      doc.fillColor('#451308').fontSize(9).font('Roboto').text('E-BİLET', 415, 185, { width: 130, align: 'center' });

      // QR Code Box (X=415, Y=230 to Y=375)
      if (qrBuffer) {
        doc.roundedRect(415, 230, 130, 135, 8).stroke('#fbe3d6');
        doc.image(qrBuffer, 430, 240, { width: 100 });
        doc.fillColor('#7c2d12').fontSize(7.5).font('Roboto').text('Telefonunuzla okutarak', 415, 345, { width: 130, align: 'center' });
        doc.text('biletinizi sorgulayabilirsiniz', 415, 355, { width: 130, align: 'center' });
      }

      // --- Left Column Cards: Ticket & Trip Details ---
      // 1. Ticket Details Box (X=50, Y=130 to Y=250)
      doc.fillColor('#1f2937').fontSize(14).font('Roboto-Bold').text('BİLET BİLGİLERİ', 50, 130);
      doc.roundedRect(50, 150, 340, 95, 8).fill('#fdf3ee');

      doc.fillColor('#7c2d12').fontSize(10).font('Roboto-Bold');
      doc.text('Satış Kanalı: ', 65, 165, { continued: true }).font('Roboto').text(booking.channel);
      doc.font('Roboto-Bold').text('Toplam Tutar: ', 65, 185, { continued: true }).font('Roboto').text(`${booking.totalAmount} ${booking.currency}`);
      doc.font('Roboto-Bold').text('İşlem Tarihi: ', 65, 205, { continued: true }).font('Roboto').text(
        new Date(booking.createdAt).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })
      );

      // 2. Trip Details Box (X=50, Y=265 to Y=375)
      const firstPassenger = booking.passengers[0];
      if (firstPassenger) {
        const trip = firstPassenger.trip;
        doc.fillColor('#1f2937').fontSize(14).font('Roboto-Bold').text('SEFER BİLGİLERİ', 50, 265);
        doc.roundedRect(50, 285, 340, 90, 8).fill('#fdf3ee');

        doc.fillColor('#7c2d12').fontSize(10).font('Roboto-Bold');
        doc.text('Güzergah: ', 65, 300, { continued: true }).font('Roboto').text(`${trip.route.originCity.name} -> ${trip.route.destCity.name}`);
        doc.font('Roboto-Bold').text('Kalkış Zamanı: ', 65, 320, { continued: true }).font('Roboto').text(
          `${new Date(trip.departureAt).toLocaleString('tr-TR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Europe/Istanbul',
          })} (TR Saati)`
        );
      }

      // --- Passenger & Seat Details Section (Y=395) ---
      doc.fillColor('#1f2937').fontSize(14).font('Roboto-Bold').text('YOLCU & KOLTUK BİLGİLERİ', 50, 395);

      let currentY = 415;
      
      // Table Header Row
      doc.rect(50, currentY, 495, 25).fill('#c2410c');
      doc.fillColor('#ffffff').fontSize(9).font('Roboto-Bold');
      doc.text('Koltuk', 65, currentY + 8);
      doc.text('Yolcu Adı Soyadı', 120, currentY + 8);
      doc.text('T.C. Kimlik / Pasaport', 300, currentY + 8);
      doc.text('Cinsiyet', 460, currentY + 8);
      
      currentY += 25;

      // Table Data Rows
      for (const p of booking.passengers) {
        doc.rect(50, currentY, 495, 25).stroke('#fbe3d6');
        doc.fillColor('#374151').fontSize(9).font('Roboto');
        doc.text(p.seatNo.toString(), 65, currentY + 8);
        doc.font('Roboto-Bold').text(`${p.firstName} ${p.lastName}`, 120, currentY + 8).font('Roboto');
        doc.text(p.tckn || p.passportNo || 'Girilmemiş', 300, currentY + 8);
        doc.text(p.gender === 'MALE' ? 'Bay' : 'Bayan', 460, currentY + 8);
        currentY += 25;
      }

      // --- Important Notes / Rules ---
      const explanationsY = Math.max(currentY + 30, 560);
      doc.moveTo(50, explanationsY).lineTo(545, explanationsY).stroke('#e5e7eb');
      
      doc.fillColor('#7c2d12').fontSize(10).font('Roboto-Bold').text('Önemli Açıklamalar:', 50, explanationsY + 15);
      doc.fillColor('#4b5563').fontSize(8.5).font('Roboto');
      doc.text('1. Sefer kalkış saatine 6 saat veya daha az kala bilet iptali ve ücret iadesi yapılamaz.', 50, explanationsY + 32);
      doc.text('2. Lütfen kalkış saatinden en az 30 dakika önce ilgili otogarda hazır bulununuz.', 50, explanationsY + 47);
      doc.text('3. Bu e-bilet yasal mevzuata uygun olarak düzenlenmiş olup, mali geçerliliği bulunmaktadır.', 50, explanationsY + 62);

      doc.end();

      writeStream.on('finish', () => resolve());
      writeStream.on('error', (err) => reject(err));
    });
  }
}
