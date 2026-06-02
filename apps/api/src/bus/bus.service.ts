import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../infra/prisma/prisma.service';
import {
  CreateSeatLayoutInput,
  CreateBusTypeInput,
  CreateBusInput,
} from '@otobus/validators';

@Injectable()
export class BusService {
  constructor(private readonly prisma: PrismaService) {}

  async getSeatLayouts() {
    return this.prisma.seatLayout.findMany({
      include: { seats: true },
      orderBy: { name: 'asc' },
    });
  }

  async createSeatLayout(input: CreateSeatLayoutInput) {
    return this.prisma.$transaction(async (tx) => {
      return tx.seatLayout.create({
        data: {
          name: input.name,
          type: input.type,
          rows: input.rows,
          seats: {
            create: input.seats.map((s) => ({
              seatNo: s.seatNo,
              row: s.row,
              col: s.col,
              isAisle: s.isAisle,
            })),
          },
        },
        include: { seats: true },
      });
    });
  }

  async getBusTypes() {
    return this.prisma.busType.findMany({
      include: { layout: true },
      orderBy: { name: 'asc' },
    });
  }

  async createBusType(input: CreateBusTypeInput) {
    return this.prisma.busType.create({
      data: {
        name: input.name,
        layoutId: input.layoutId,
        features: input.features,
      },
      include: { layout: true },
    });
  }

  async getBuses() {
    return this.prisma.bus.findMany({
      include: {
        busType: {
          include: { layout: true },
        },
      },
      orderBy: { plate: 'asc' },
    });
  }

  async createBus(input: CreateBusInput) {
    const existing = await this.prisma.bus.findUnique({
      where: { plate: input.plate.toUpperCase() },
    });
    if (existing) {
      throw new ConflictException('Bu plakaya sahip araç zaten mevcut');
    }

    return this.prisma.bus.create({
      data: {
        plate: input.plate.toUpperCase(),
        busTypeId: input.busTypeId,
        active: input.active,
      },
      include: {
        busType: {
          include: { layout: true },
        },
      },
    });
  }
}
