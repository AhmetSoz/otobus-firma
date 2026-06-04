const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const updatedBooking = await prisma.booking.update({
    where: { pnr: 'UH63N6' },
    data: {
      status: 'TICKETED',
    },
  });
  console.log('Updated Booking:', updatedBooking);
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
