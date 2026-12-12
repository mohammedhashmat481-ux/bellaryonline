import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Bellary Online core PostgreSQL data...');

  // 1. Initial Admin user from env (never overwrites existing password)
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.warn(
      '[seed] ADMIN_EMAIL or ADMIN_PASSWORD not set — skipping admin user creation.'
    );
  } else {
    const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await prisma.user.create({
        data: {
          email: adminEmail,
          fullName: 'Store Owner',
          passwordHash,
          role: UserRole.ADMIN,
        },
      });
      console.log(`[seed] Created initial ADMIN account: ${adminEmail}`);
    } else {
      console.log(`[seed] Admin account already exists (${adminEmail}) — keeping existing password.`);
    }
  }

  // 2. Delivery Zones
  const zones = [
    {
      name: 'Ballari & Vijayanagara Local Zone',
      pinPrefix: '583',
      fee: 29,
      freeAbove: 499,
      etaMinDays: 1,
      etaMaxDays: 1,
      codAvailable: true,
      sortOrder: 1,
    },
    {
      name: 'Bengaluru Metro Zone',
      pinPrefix: '560',
      fee: 49,
      freeAbove: 699,
      etaMinDays: 2,
      etaMaxDays: 3,
      codAvailable: true,
      sortOrder: 2,
    },
    {
      name: 'Pan-India Standard',
      pinPrefix: '*',
      fee: 59,
      freeAbove: 799,
      etaMinDays: 3,
      etaMaxDays: 5,
      codAvailable: true,
      sortOrder: 99,
    },
  ];
  for (const z of zones) {
    await prisma.deliveryZone.upsert({
      where: { pinPrefix: z.pinPrefix },
      update: {},
      create: z,
    });
  }

  // 3. Bookable Services
  const services = [
    {
      slug: 'ac-service',
      name: 'AC Foam-Jet Servicing & Checkup',
      description: 'Deep foam-jet indoor & outdoor cleaning with gas pressure check.',
      priceInr: 599,
      durationMins: 60,
      dailyCapacityPerSlot: 2,
      sortOrder: 1,
    },
    {
      slug: 'ro-service',
      name: 'RO Water Purifier Filter & TDS Check',
      description: 'Complete filter inspection, TDS calibration and membrane flush.',
      priceInr: 399,
      durationMins: 45,
      dailyCapacityPerSlot: 2,
      sortOrder: 2,
    },
    {
      slug: 'appliance-install',
      name: 'Home Appliance Installation & Demo',
      description: 'Wall mounting or setup and usage walkthrough by verified technician.',
      priceInr: 449,
      durationMins: 45,
      dailyCapacityPerSlot: 2,
      sortOrder: 3,
    },
  ];
  for (const srv of services) {
    await prisma.bookableService.upsert({
      where: { slug: srv.slug },
      update: {},
      create: srv,
    });
  }

  // 4. Core categories & sample product (preserve existing behavior)
  const categories = [
    {
      slug: 'electronics',
      name: 'Electronics & Audio',
      description: 'Wireless audio, fast chargers, smart wearables and everyday tech built to last.',
      aspectRatio: '1:1',
      sortOrder: 1,
    },
    {
      slug: 'home-kitchen',
      name: 'Home & Kitchen',
      description: 'Tri-ply cookware, smart appliances, cotton bedding and storage crafted for Indian homes.',
      aspectRatio: '4:5',
      sortOrder: 2,
    },
    {
      slug: 'fashion',
      name: 'Fashion & Footwear',
      description: 'Handloom-inspired kurtas, breathable linen shirts and cushioned walking shoes.',
      aspectRatio: '4:5',
      sortOrder: 3,
    },
    {
      slug: 'groceries',
      name: 'Groceries & Staples',
      description: 'Single-origin spices, cold-pressed groundnut oil, unpolished dals and daily essentials.',
      aspectRatio: '1:1',
      sortOrder: 4,
    },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  const electronics = await prisma.category.findUniqueOrThrow({ where: { slug: 'electronics' } });

  const product = await prisma.product.upsert({
    where: { slug: 'kaveri-anc-wireless-headphones' },
    update: {},
    create: {
      slug: 'kaveri-anc-wireless-headphones',
      sku: 'BO-EL-101',
      name: 'Studio Quiet ANC Wireless Headphones (45h Battery)',
      brand: 'Kaveri Sound',
      shortSummary: 'Active noise cancellation, dual-device Bluetooth 5.3 and soft memory-foam earcups.',
      description:
        'Engineered for clear calls in busy Indian cities and distraction-free focus at home. Features 40mm dynamic drivers and USB-C fast charging.',
      categoryId: electronics.id,
      basePrice: 3999,
      salePrice: 2999,
      freeDelivery: true,
      countryOfOrigin: 'India',
      returnWindowDays: 7,
      warrantySummary: '1 Year Manufacturer Warranty across India',
      isFeatured: true,
      isTrending: true,
      isBestSeller: true,
      ratingAvg: 4.7,
      ratingCount: 318,
      priceHistory: {
        create: [{ price: 3999 }, { price: 2999 }],
      },
      variants: {
        create: [
          {
            sku: 'BO-EL-101-NAVY',
            title: 'Midnight Navy',
            colorHex: '#14213D',
            attributes: { color: 'Midnight Navy', colorHex: '#14213D' },
            price: 3999,
            salePrice: 2999,
            stockQty: 14,
          },
        ],
      },
    },
  });

  const historyCount = await prisma.priceHistory.count({ where: { productId: product.id } });
  if (historyCount === 0) {
    await prisma.priceHistory.createMany({
      data: [
        { productId: product.id, price: 3999, recordedAt: new Date(Date.now() - 3 * 86400000) },
        { productId: product.id, price: 2999, recordedAt: new Date() },
      ],
    });
  }

  console.log('[seed] Core seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
