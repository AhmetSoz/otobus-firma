import { Injectable } from '@nestjs/common';
import { PrismaService } from '../infra/prisma/prisma.service';
import { CreateRouteInput } from '@otobus/validators';

@Injectable()
export class RouteService {
  constructor(private readonly prisma: PrismaService) {}

  async getRoutes() {
    return this.prisma.route.findMany({
      include: {
        originCity: true,
        destCity: true,
        stops: {
          include: { terminal: true },
          orderBy: { sequence: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createRoute(input: CreateRouteInput) {
    return this.prisma.$transaction(async (tx) => {
      return tx.route.create({
        data: {
          name: input.name,
          originCityId: input.originCityId,
          destCityId: input.destCityId,
          stops: {
            create: input.stops.map((stop) => ({
              terminalId: stop.terminalId,
              sequence: stop.sequence,
              kmFromStart: stop.kmFromStart,
              minutesFromStart: stop.minutesFromStart,
            })),
          },
        },
        include: {
          originCity: true,
          destCity: true,
          stops: {
            include: { terminal: true },
            orderBy: { sequence: 'asc' },
          },
        },
      });
    });
  }
}
