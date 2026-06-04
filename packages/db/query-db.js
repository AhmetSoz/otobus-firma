const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const booking = await prisma.booking.findUnique({
    where: { pnr: 'UH63N6' },
    include: {
      passengers: true,
      payments: true,
    }
  });
  console.log('Booking details:', JSON.stringify(booking, null, 2));
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
