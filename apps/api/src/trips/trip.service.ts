import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../infra/prisma/prisma.service';
import { CreateTripInput } from '@otobus/validators';

@Injectable()
export class TripService {
  constructor(private readonly prisma: PrismaService) {}

  async searchTrips(from: string, to: string, date: string) {
    // TRT (UTC+3) günü başlangıç ve bitişini hesapla
    const trtDate = new Date(`${date}T00:00:00+03:00`);
    const startOfDay = new Date(trtDate.getTime());
    const endOfDay = new Date(trtDate.getTime() + 24 * 60 * 60 * 1000 - 1);

    const trips = await this.prisma.trip.findMany({
      where: {
        route: {
          originCity: {
            OR: [{ id: from }, { slug: from }],
          },
          destCity: {
            OR: [{ id: to }, { slug: to }],
          },
          active: true,
        },
        departureAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: {
          in: ['SCHEDULED', 'ON_SALE'],
        },
      },
      include: {
        route: {
          include: {
            originCity: true,
            destCity: true,
          },
        },
        bus: {
          include: {
            busType: {
              include: {
                layout: true,
              },
            },
          },
        },
        stops: {
          include: { terminal: true },
          orderBy: { sequence: 'asc' },
        },
        seats: {
          select: {
            status: true,
          },
        },
      },
      orderBy: { departureAt: 'asc' },
    });

    return trips.map((trip) => {
      const totalSeats = trip.seats.length;
      const availableSeats = trip.seats.filter((s) => s.status === 'AVAILABLE').length;
      return {
        id: trip.id,
        routeId: trip.routeId,
        busId: trip.busId,
        departureAt: trip.departureAt,
        arrivalEstimateAt: trip.arrivalEstimateAt,
        status: trip.status,
        currency: trip.currency,
        basePrice: trip.basePrice,
        route: trip.route,
        bus: trip.bus,
        stops: trip.stops,
        totalSeatsCount: totalSeats,
        availableSeatsCount: availableSeats,
      };
    });
  }

  async getTripDetails(tripId: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        route: {
          include: { originCity: true, destCity: true },
        },
        bus: {
          include: {
            busType: {
              include: {
                layout: {
                  include: { seats: true },
                },
              },
            },
          },
        },
        stops: {
          include: { terminal: true },
          orderBy: { sequence: 'asc' },
        },
        seats: {
          orderBy: { seatNo: 'asc' },
        },
      },
    });

    if (!trip) {
      throw new NotFoundException('Sefer bulunamadı');
    }

    // Merge layout positions directly into trip seats list for effortless frontend CSS grid rendering
    const layoutSeats = trip.bus.busType.layout.seats;
    const seatsMap = trip.seats.map((tSeat) => {
      const lSeat = layoutSeats.find((s) => s.seatNo === tSeat.seatNo);
      return {
        id: tSeat.id,
        seatNo: tSeat.seatNo,
        status: tSeat.status,
        gender: tSeat.gender,
        passengerId: tSeat.passengerId,
        row: lSeat?.row ?? 0,
        col: lSeat?.col ?? 0,
        isAisle: lSeat?.isAisle ?? false,
      };
    });

    return {
      id: trip.id,
      routeId: trip.routeId,
      busId: trip.busId,
      departureAt: trip.departureAt,
      arrivalEstimateAt: trip.arrivalEstimateAt,
      status: trip.status,
      currency: trip.currency,
      basePrice: trip.basePrice,
      route: trip.route,
      bus: trip.bus,
      stops: trip.stops,
      seats: seatsMap,
      layoutType: trip.bus.busType.layout.type,
      layoutRows: trip.bus.busType.layout.rows,
    };
  }

  async createTrip(input: CreateTripInput) {
    const route = await this.prisma.route.findUnique({
      where: { id: input.routeId },
      include: { stops: true },
    });
    if (!route) {
      throw new NotFoundException('Seçilen hat bulunamadı');
    }

    const bus = await this.prisma.bus.findUnique({
      where: { id: input.busId },
      include: {
        busType: {
          include: {
            layout: {
              include: { seats: true },
            },
          },
        },
      },
    });
    if (!bus) {
      throw new NotFoundException('Seçilen otobüs bulunamadı');
    }

    const departureAt = new Date(input.departureAt);
    let arrivalEstimateAt = input.arrivalEstimateAt ? new Date(input.arrivalEstimateAt) : null;
    if (!arrivalEstimateAt) {
      const lastStop = route.stops.reduce((max, s) => (s.sequence > max.sequence ? s : max), route.stops[0]!);
      const totalMinutes = lastStop.minutesFromStart ?? 360;
      arrivalEstimateAt = new Date(departureAt.getTime() + totalMinutes * 60 * 1000);
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Create Trip
      const trip = await tx.trip.create({
        data: {
          routeId: input.routeId,
          busId: input.busId,
          departureAt,
          arrivalEstimateAt,
          basePrice: input.basePrice,
          status: 'ON_SALE',
        },
      });

      // 2. Materialize Trip Seats
      const seatsToCreate = bus.busType.layout.seats.map((seat) => ({
        tripId: trip.id,
        seatNo: seat.seatNo,
        status: 'AVAILABLE' as const,
        gender: 'EMPTY' as const,
      }));
      await tx.tripSeat.createMany({
        data: seatsToCreate,
      });

      // 3. Create Trip Stops
      const tripStopsToCreate = route.stops.map((stop) => {
        const minutes = stop.minutesFromStart ?? 0;
        const departAt = new Date(departureAt.getTime() + minutes * 60 * 1000);
        return {
          tripId: trip.id,
          terminalId: stop.terminalId,
          sequence: stop.sequence,
          departAt,
        };
      });
      await tx.tripStop.createMany({
        data: tripStopsToCreate,
      });

      return tx.trip.findUnique({
        where: { id: trip.id },
        include: {
          route: {
            include: { originCity: true, destCity: true },
          },
          bus: {
            include: { busType: true },
          },
          stops: {
            include: { terminal: true },
            orderBy: { sequence: 'asc' },
          },
          seats: true,
        },
      });
    });
  }
}
