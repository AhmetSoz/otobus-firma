import { PrismaClient, LayoutType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const already = await prisma.setting.findUnique({ where: { key: 'seeded' } });
  if (already) {
    console.log('Seed zaten uygulanmış, atlanıyor.');
    return;
  }

  // Şehirler
  const istanbul = await prisma.city.create({
    data: { name: 'İstanbul', slug: 'istanbul', plateCode: 34 },
  });
  const ankara = await prisma.city.create({
    data: { name: 'Ankara', slug: 'ankara', plateCode: 6 },
  });
  await prisma.city.create({ data: { name: 'Trabzon', slug: 'trabzon', plateCode: 61 } });

  // Terminaller
  const istTerminal = await prisma.terminal.create({
    data: { cityId: istanbul.id, name: 'İstanbul Otogarı (Esenler)', code: 'IST' },
  });
  const ankTerminal = await prisma.terminal.create({
    data: { cityId: ankara.id, name: 'AŞTİ', code: 'ANK' },
  });

  // Hat: İstanbul -> Ankara
  const route = await prisma.route.create({
    data: {
      name: 'İstanbul - Ankara',
      originCityId: istanbul.id,
      destCityId: ankara.id,
      stops: {
        create: [
          { terminalId: istTerminal.id, sequence: 1, kmFromStart: 0, minutesFromStart: 0 },
          { terminalId: ankTerminal.id, sequence: 2, kmFromStart: 450, minutesFromStart: 360 },
        ],
      },
    },
  });

  // Koltuk düzeni 2+1 (39 koltuk)
  const seatNumbers = Array.from({ length: 39 }, (_, i) => String(i + 1));
  const layout = await prisma.seatLayout.create({
    data: {
      name: '2+1 Standart',
      type: LayoutType.L2P1,
      rows: 13,
      seats: {
        create: seatNumbers.map((no, idx) => ({
          seatNo: no,
          row: Math.floor(idx / 3) + 1,
          col: (idx % 3) + 1,
          isAisle: idx % 3 === 1,
        })),
      },
    },
  });

  const busType = await prisma.busType.create({
    data: { name: 'Travego 2+1', layoutId: layout.id, features: ['wifi', 'usb', 'tv', 'ikram'] },
  });
  const bus = await prisma.bus.create({ data: { plate: '34 ABC 123', busTypeId: busType.id } });

  // Seferler: bugünden sonraki 3 gün, 09:00 TRT (= 06:00 UTC, §43.3)
  let tripCount = 0;
  for (let d = 1; d <= 3; d += 1) {
    const dep = new Date();
    dep.setUTCHours(6, 0, 0, 0);
    dep.setUTCDate(dep.getUTCDate() + d);
    const arr = new Date(dep.getTime() + 6 * 60 * 60 * 1000);
    await prisma.trip.create({
      data: {
        routeId: route.id,
        busId: bus.id,
        departureAt: dep,
        arrivalEstimateAt: arr,
        status: 'ON_SALE',
        basePrice: '450.00',
        stops: {
          create: [
            { terminalId: istTerminal.id, sequence: 1, departAt: dep },
            { terminalId: ankTerminal.id, sequence: 2, departAt: arr },
          ],
        },
        seats: { create: seatNumbers.map((no) => ({ seatNo: no })) },
      },
    });
    tripCount += 1;
  }

  // Admin kullanıcı (yalnız geliştirme)
  const passwordHash = await bcrypt.hash('admin1234', 10);
  await prisma.user.create({
    data: {
      email: 'admin@otobus.local',
      passwordHash,
      role: 'SUPER_ADMIN',
      firstName: 'Sistem',
      lastName: 'Yönetici',
    },
  });

  await prisma.setting.create({
    data: { key: 'seeded', value: { at: new Date().toISOString() } },
  });

  console.log(`Seed tamam: ${tripCount} sefer + admin@otobus.local / admin1234 (DEV)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
