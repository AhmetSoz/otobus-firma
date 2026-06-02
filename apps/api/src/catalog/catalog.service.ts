import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../infra/prisma/prisma.service';
import { CreateCityInput, CreateTerminalInput } from '@otobus/validators';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async getCities() {
    return this.prisma.city.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async createCity(input: CreateCityInput) {
    const existing = await this.prisma.city.findUnique({
      where: { slug: input.slug },
    });
    if (existing) {
      throw new ConflictException('Bu şehir zaten mevcut');
    }
    return this.prisma.city.create({
      data: input,
    });
  }

  async getTerminals(cityId?: string) {
    return this.prisma.terminal.findMany({
      where: cityId ? { cityId } : {},
      include: { city: true },
      orderBy: { name: 'asc' },
    });
  }

  async createTerminal(input: CreateTerminalInput) {
    return this.prisma.terminal.create({
      data: input,
    });
  }
}
