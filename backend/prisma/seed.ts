import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Bellary Online PostgreSQL database...');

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
      update: cat,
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
      shortSummary: 'Active noise cancellation, dual-device Bluetooth 5.3 and soft memory-foam earcups.',
      description:
        'Engineered for clear calls in busy Indian cities and distraction-free focus at home. Features 40mm dynamic drivers and USB-C fast charging.',
      categoryId: electronics.id,
      basePrice: 3999,
      salePrice: 2999,
      countryOfOrigin: 'India',
      returnWindowDays: 7,
      warrantySummary: '1 Year Manufacturer Warranty across India',
      isFeatured: true,
      isTrending: true,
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
            attributes: { color: 'Midnight Navy', colorHex: '#14213D' },
            price: 3999,
            salePrice: 2999,
            stockQty: 14,
          },
        ],
      },
    },
  });

  console.log(`Seeded categories and sample product (${product.slug}).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
