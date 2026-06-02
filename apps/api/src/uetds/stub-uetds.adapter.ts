import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../infra/prisma/prisma.service';
import type { UetdsPort, SendUetdsInput } from './uetds.ports';

@Injectable()
export class StubUetdsAdapter implements UetdsPort {
  private readonly logger = new Logger(StubUetdsAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async reportTrip(input: SendUetdsInput): Promise<{ success: boolean; refNo?: string; error?: string }> {
    this.logger.log(`[StubUetdsAdapter] U-ETDS Bakanlık bildirimi yapılıyor: TripId=${input.tripId}, PNR=${input.pnr}`);
    
    try {
      const refNo = `uetds_ref_${Math.random().toString(36).substring(7).toUpperCase()}`;
      
      await this.prisma.uetdsRecord.create({
        data: {
          tripId: input.tripId,
          status: 'sent',
          payload: {
            pnr: input.pnr,
            passengers: input.passengers,
            referenceNumber: refNo,
          },
          sentAt: new Date(),
        },
      });

      return { success: true, refNo };
    } catch (error: any) {
      this.logger.error('Failed to write UETDS record', error);
      return { success: false, error: error.message };
    }
  }
}
