/**
 * Database seed — idempotent (safe to run repeatedly via upsert).
 *
 * Seeds:
 *   • Roles: USER, ADMIN
 *   • Default medicine categories
 *   • A default admin account (change the password after first login!)
 *
 * Run with: `npm run prisma:seed`  (also runs after `prisma migrate reset`)
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);

// Default admin credentials (override via env when desired).
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@medinotify.ai';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123';

const CATEGORIES = [
  { name: 'Tablet', description: 'Solid oral dosage' },
  { name: 'Capsule', description: 'Encapsulated medication' },
  { name: 'Syrup', description: 'Liquid oral medication' },
  { name: 'Injection', description: 'Injectable medication' },
  { name: 'Drops', description: 'Eye/ear/nasal drops' },
  { name: 'Inhaler', description: 'Respiratory medication' },
  { name: 'Ointment', description: 'Topical application' },
  { name: 'Other', description: 'Uncategorized' },
];

async function main() {
  // 1. Roles
  const [, adminRole] = await Promise.all([
    prisma.role.upsert({
      where: { name: 'USER' },
      update: {},
      create: { name: 'USER', description: 'Standard application user' },
    }),
    prisma.role.upsert({
      where: { name: 'ADMIN' },
      update: {},
      create: { name: 'ADMIN', description: 'System administrator' },
    }),
  ]);
  console.log('✔ Roles seeded (USER, ADMIN)');

  // 2. Medicine categories
  await Promise.all(
    CATEGORIES.map((c) =>
      prisma.medicineCategory.upsert({
        where: { name: c.name },
        update: { description: c.description },
        create: c,
      })
    )
  );
  console.log(`✔ ${CATEGORIES.length} medicine categories seeded`);

  // 3. Default admin user
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);
  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {},
    create: {
      fullName: 'System Administrator',
      email: ADMIN_EMAIL,
      passwordHash,
      roleId: adminRole.id,
      status: 'ACTIVE',
    },
  });
  console.log(`✔ Admin user ready → ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);

  console.log('\n🌱 Seed complete.');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error('❌ Seed failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
