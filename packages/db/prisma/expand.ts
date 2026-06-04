/**
 * Eklemeli veri genişletme — daha fazla şehir, rota ve sefer.
 * Güvenli/idempotent: mevcut veriyi SİLMEZ, tekrar çalıştırılabilir (var olanı atlar).
 * Çalıştır: pnpm --filter @otobus/db run expand
 */
import { PrismaClient, LayoutType } from '@prisma/client';

const prisma = new PrismaClient();

// [ad, slug, plaka]
const CITIES: [string, string, number][] = [
  ['İstanbul', 'istanbul', 34],
  ['Ankara', 'ankara', 6],
  ['İzmir', 'izmir', 35],
  ['Bursa', 'bursa', 16],
  ['Antalya', 'antalya', 7],
  ['Adana', 'adana', 1],
  ['Konya', 'konya', 42],
  ['Trabzon', 'trabzon', 61],
  ['Gaziantep', 'gaziantep', 27],
  ['Samsun', 'samsun', 55],
  ['Eskişehir', 'eskisehir', 26],
  ['Kayseri', 'kayseri', 38],
];

// [originSlug, destSlug, km, dakika, fiyat]
const ROUTES: [string, string, number, number, string][] = [
  ['istanbul', 'ankara', 450, 330, '650.00'],
  ['ankara', 'istanbul', 450, 330, '650.00'],
  ['istanbul', 'izmir', 480, 360, '700.00'],
  ['izmir', 'istanbul', 480, 360, '700.00'],
  ['istanbul', 'antalya', 700, 480, '850.00'],
  ['antalya', 'istanbul', 700, 480, '850.00'],
  ['istanbul', 'bursa', 155, 150, '350.00'],
  ['bursa', 'istanbul', 155, 150, '350.00'],
  ['ankara', 'izmir', 580, 420, '700.00'],
  ['izmir', 'ankara', 580, 420, '700.00'],
  ['ankara', 'antalya', 480, 360, '650.00'],
  ['antalya', 'ankara', 480, 360, '650.00'],
  ['ankara', 'konya', 260, 210, '450.00'],
  ['ankara', 'trabzon', 740, 600, '950.00'],
  ['adana', 'gaziantep', 220, 180, '400.00'],
  ['istanbul', 'trabzon', 1080, 900, '1100.00'],
];

const DEP_HOURS_TRT = [10, 23]; // günde 2 sefer (TRT). UTC = TRT - 3
const DAYS = 5; // bugün + sonraki 4 gün

async function ensureCities() {
  const map = new Map<string, string>(); // slug -> cityId
  for (const [name, slug, plate] of CITIES) {
    const city = await prisma.city.upsert({
      where: { slug },
      update: { name, plateCode: plate },
      create: { name, slug, plateCode: plate },
    });
    map.set(slug, city.id);
  }
  return map;
}

async function ensureTerminals(cityBySlug: Map<string, string>) {
  const map = new Map<string, string>(); // slug -> terminalId
  for (const [slug, cityId] of cityBySlug) {
    let terminal = await prisma.terminal.findFirst({ where: { cityId } });
    if (!terminal) {
      const cityName = CITIES.find((c) => c[1] === slug)?.[0] ?? slug;
      terminal = await prisma.terminal.create({
        data: { cityId, name: `${cityName} Otogarı`, code: slug.slice(0, 3).toUpperCase() },
      });
    }
    map.set(slug, terminal.id);
  }
  return map;
}

async function ensureLayout(name: string, type: LayoutType, count: number) {
  let layout = await prisma.seatLayout.findFirst({ where: { type }, include: { seats: true } });
  if (!layout) {
    const seatNos = Array.from({ length: count }, (_, i) => String(i + 1));
    const perRow = type === LayoutType.L2P1 ? 3 : 4;
    layout = await prisma.seatLayout.create({
      data: {
        name,
        type,
        rows: Math.ceil(count / perRow),
        seats: {
          create: seatNos.map((no, idx) => ({
            seatNo: no,
            row: Math.floor(idx / perRow) + 1,
            col: (idx % perRow) + 1,
            isAisle: type === LayoutType.L2P1 ? idx % perRow === 1 : idx % perRow === 1,
          })),
        },
      },
      include: { seats: true },
    });
  }
  return { id: layout.id, seatNos: layout.seats.map((s) => s.seatNo) };
}

async function ensureBusType(name: string, layoutId: string) {
  let bt = await prisma.busType.findFirst({ where: { name } });
  if (!bt) {
    bt = await prisma.busType.create({
      data: { name, layoutId, features: ['wifi', 'usb', 'tv', 'ikram'] },
    });
  }
  return bt.id;
}

async function ensureBus(plate: string, busTypeId: string) {
  return prisma.bus.upsert({
    where: { plate },
    update: {},
    create: { plate, busTypeId },
  });
}

async function ensureRoute(
  originSlug: string,
  destSlug: string,
  km: number,
  minutes: number,
  cityBySlug: Map<string, string>,
  terminalBySlug: Map<string, string>,
) {
  const originCityId = cityBySlug.get(originSlug)!;
  const destCityId = cityBySlug.get(destSlug)!;
  let route = await prisma.route.findFirst({ where: { originCityId, destCityId } });
  if (!route) {
    const oName = CITIES.find((c) => c[1] === originSlug)?.[0] ?? originSlug;
    const dName = CITIES.find((c) => c[1] === destSlug)?.[0] ?? destSlug;
    route = await prisma.route.create({
      data: {
        name: `${oName} - ${dName}`,
        originCityId,
        destCityId,
        stops: {
          create: [
            { terminalId: terminalBySlug.get(originSlug)!, sequence: 1, kmFromStart: 0, minutesFromStart: 0 },
            { terminalId: terminalBySlug.get(destSlug)!, sequence: 2, kmFromStart: km, minutesFromStart: minutes },
          ],
        },
      },
    });
  }
  return route.id;
}

async function main() {
  console.log('Genişletme başlıyor (eklemeli, güvenli)...');
  const cityBySlug = await ensureCities();
  const terminalBySlug = await ensureTerminals(cityBySlug);

  const l2p1 = await ensureLayout('2+1 Standart', LayoutType.L2P1, 39);
  const l2p2 = await ensureLayout('2+2 Standart', LayoutType.L2P2, 45);
  const bt2p1 = await ensureBusType('Travego 2+1', l2p1.id);
  const bt2p2 = await ensureBusType('Tourismo 2+2', l2p2.id);

  // Araç havuzu (yarısı 2+1, yarısı 2+2)
  const buses: { id: string; seatNos: string[] }[] = [];
  for (let i = 1; i <= 4; i += 1) {
    const b = await ensureBus(`34 OS ${100 + i}`, bt2p1);
    buses.push({ id: b.id, seatNos: l2p1.seatNos });
  }
  for (let i = 1; i <= 4; i += 1) {
    const b = await ensureBus(`06 OS ${200 + i}`, bt2p2);
    buses.push({ id: b.id, seatNos: l2p2.seatNos });
  }

  let busIdx = 0;
  let tripCount = 0;

  for (const [oSlug, dSlug, km, minutes, price] of ROUTES) {
    const routeId = await ensureRoute(oSlug, dSlug, km, minutes, cityBySlug, terminalBySlug);
    const oTerminal = terminalBySlug.get(oSlug)!;
    const dTerminal = terminalBySlug.get(dSlug)!;

    for (let d = 0; d < DAYS; d += 1) {
      for (const hourTrt of DEP_HOURS_TRT) {
        const dep = new Date();
        dep.setUTCHours(hourTrt - 3, 0, 0, 0);
        dep.setUTCDate(dep.getUTCDate() + d);
        const arr = new Date(dep.getTime() + minutes * 60 * 1000);

        const exists = await prisma.trip.findFirst({ where: { routeId, departureAt: dep } });
        if (exists) continue;

        const bus = buses[busIdx % buses.length]!;
        busIdx += 1;

        const trip = await prisma.trip.create({
          data: {
            routeId,
            busId: bus.id,
            departureAt: dep,
            arrivalEstimateAt: arr,
            status: 'ON_SALE',
            basePrice: price,
            stops: {
              create: [
                { terminalId: oTerminal, sequence: 1, departAt: dep },
                { terminalId: dTerminal, sequence: 2, departAt: arr },
              ],
            },
          },
        });

        await prisma.tripSeat.createMany({
          data: bus.seatNos.map((no) => ({ tripId: trip.id, seatNo: no })),
          skipDuplicates: true,
        });
        tripCount += 1;
      }
    }
  }

  const totalCities = await prisma.city.count();
  const totalRoutes = await prisma.route.count();
  const totalTrips = await prisma.trip.count();
  console.log(
    `Genişletme tamam → +${tripCount} yeni sefer. Toplam: ${totalCities} şehir, ${totalRoutes} rota, ${totalTrips} sefer.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
