import { Controller, Get, Param, Query, Res, BadRequestException } from '@nestjs/common';
import { Response } from 'express';
import * as fs from 'fs';
import { TicketingService } from './ticketing.service';

@Controller('tickets')
export class TicketingController {
  constructor(private readonly ticketingService: TicketingService) {}

  @Get(':pnr/pdf')
  async getTicketPdf(
    @Param('pnr') pnr: string,
    @Query('lastName') lastName: string,
    @Res() res: Response,
  ) {
    if (!lastName) {
      throw new BadRequestException('Soyad (lastName) parametresi gereklidir');
    }

    try {
      const filePath = await this.ticketingService.getTicketPdfStream(pnr, lastName);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=bilet-${pnr}.pdf`);
      
      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);
    } catch (err) {
      const error = err as any;
      res.status(error.status || 500).json({
        type: '/errors/bad-request',
        title: error.message || 'Bilet indirilemedi',
        status: error.status || 500,
        instance: `/v1/tickets/${pnr}/pdf`,
      });
    }
  }
}
