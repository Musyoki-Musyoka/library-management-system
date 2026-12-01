import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const spaces = [
  { name: 'Room A', capacity: 4, description: 'Small group room' },
  { name: 'Room B', capacity: 6, description: 'Medium group room' },
  { name: 'Quiet Pod', capacity: 1, description: 'Single silent study' },
  { name: 'Group Table', capacity: 8, description: 'Open-plan table' },
];

async function main() {
  for (const space of spaces) {
    await prisma.space.upsert({
      where: { name: space.name },
      update: {},
      create: space,
    });
  }

  const count = await prisma.space.count();
  console.log(`Seeded spaces. Total in database: ${count}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());