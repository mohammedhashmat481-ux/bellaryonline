import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { asyncHandler, HttpError, paramStr } from '../../lib/http';
import { getPrior30Map } from '../../lib/pricing';
import { serializeDecimals, toNumber, toOptionalNumber } from '../../lib/serialize';
import { getSettings } from '../settings/settings.service';
import { mapProductDto } from './catalog.mapper';

export const catalogRouter = Router();

catalogRouter.get(
  '/settings/public',
  asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const settings = await getSettings();
    res.json({ settings });
  })
);

catalogRouter.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const rows = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        imageUrl: true,
        aspectRatio: true,
        _count: {
          select: {
            products: { where: { isActive: true, archivedAt: null } },
          },
        },
      },
    });

    const categories = rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      tagline: c.description ? c.description.slice(0, 60) : 'Explore collection',
      description: c.description || '',
      imageUrl: c.imageUrl || '',
      aspectRatio: (c.aspectRatio === '1:1' ? '1:1' : '4:5') as '1:1' | '4:5',
      productCount: c._count.products,
    }));

    res.json({ categories });
  })
);

catalogRouter.get(
  '/products',
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(48, Math.max(1, Number(req.query.limit || 20)));
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popularity';
    const idsParam = typeof req.query.ids === 'string' ? req.query.ids.trim() : undefined;

    const now = new Date();
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      archivedAt: null,
      ...(categorySlug && categorySlug !== 'all' ? { category: { slug: categorySlug } } : {}),
      ...(req.query.featured === '1' ? { isFeatured: true } : {}),
      ...(req.query.trending === '1' ? { isTrending: true } : {}),
      ...(req.query.bestseller === '1' ? { isBestSeller: true } : {}),
      ...(req.query.new === '1' ? { isNewArrival: true } : {}),
      ...(req.query.deals === '1' ? { saleEndsAt: { gt: now }, salePrice: { not: null } } : {}),
      ...(idsParam
        ? { id: { in: idsParam.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 48) } }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { brand: { contains: search, mode: 'insensitive' } },
              { shortSummary: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      sort === 'price_asc'
        ? [{ salePrice: 'asc' }, { basePrice: 'asc' }]
        : sort === 'price_desc'
        ? [{ basePrice: 'desc' }]
        : sort === 'rating'
        ? [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }]
        : sort === 'newest'
        ? [{ createdAt: 'desc' }]
        : [{ sortOrder: 'asc' }, { ratingCount: 'desc' }];

    const [total, rows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: { select: { slug: true, name: true, aspectRatio: true } },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { where: { isActive: true } },
        },
      }),
    ]);

    const priorMap = await getPrior30Map(
      prisma,
      rows.map((r) => r.id)
    );
    const items = rows.map((row) => mapProductDto(row, priorMap));

    res.json({
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      items,
    });
  })
);

catalogRouter.get(
  '/products/:slug',
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    const row = await prisma.product.findUnique({
      where: { slug: paramStr(req.params.slug) },
      include: {
        category: { select: { slug: true, name: true, aspectRatio: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { user: { select: { fullName: true } } },
        },
      },
    });

    if (!row || !row.isActive || row.archivedAt !== null) {
      throw new HttpError(404, 'NOT_FOUND', 'Product not found.');
    }

    const priorMap = await getPrior30Map(prisma, [row.id]);
    const product = mapProductDto(row, priorMap);

    res.json({
      product,
      prior30DayLowestPrice: product.prior30DayLowestPrice ?? product.price,
    });
  })
);

catalogRouter.get(
  '/home-ads',
  asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const now = new Date();
    const ads = await prisma.homeAd.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: [{ slot: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    res.json({
      ads: ads.map((ad) => ({
        id: ad.id,
        slot: ad.slot,
        tag: ad.tag,
        title: ad.title,
        subtitle: ad.subtitle || '',
        imageUrl: ad.imageUrl,
        price: toOptionalNumber(ad.price),
        compareAtPrice: toOptionalNumber(ad.compareAtPrice),
        pricePrefix: ad.pricePrefix || undefined,
        discountBadge: ad.discountBadge || undefined,
        ctaText: ad.ctaText,
        linkType: ad.linkType,
        linkValue: ad.linkValue || '',
        isSponsored: ad.isSponsored,
        sortOrder: ad.sortOrder,
      })),
    });
  })
);

catalogRouter.get(
  '/services',
  asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const services = await prisma.bookableService.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    res.json({ services: serializeDecimals(services) });
  })
);

catalogRouter.get(
  '/offers/public',
  asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const now = new Date();
    const offers = await prisma.offer.findMany({
      where: {
        isActive: true,
        endsAt: { gt: now },
      },
      orderBy: { startsAt: 'asc' },
    });
    res.json({ offers: serializeDecimals(offers) });
  })
);

const validateCouponSchema = z.object({
  code: z.string().min(1, 'Enter a coupon code'),
  subtotal: z.number().min(0),
});

catalogRouter.post(
  '/coupons/validate',
  asyncHandler(async (req, res) => {
    const { code, subtotal } = validateCouponSchema.parse(req.body);
    const cleanCode = code.trim().toUpperCase();
    const now = new Date();

    const offer = await prisma.offer.findUnique({ where: { code: cleanCode } });
    if (!offer || !offer.isActive || offer.startsAt > now || offer.endsAt < now) {
      res.json({
        valid: false,
        discount: 0,
        message: `Coupon "${cleanCode}" is invalid or expired.`,
      });
      return;
    }

    if (offer.usageLimit !== null && offer.usedCount >= offer.usageLimit) {
      res.json({
        valid: false,
        discount: 0,
        message: `Coupon "${cleanCode}" has reached its usage limit.`,
      });
      return;
    }

    const minOrder = toOptionalNumber(offer.minOrderValue);
    if (minOrder !== null && subtotal < minOrder) {
      res.json({
        valid: false,
        discount: 0,
        message: `${cleanCode} requires a minimum order of ₹${minOrder.toLocaleString('en-IN')}.`,
      });
      return;
    }

    const val = toNumber(offer.discountVal);
    const discount =
      offer.discountType === 'PERCENT'
        ? Math.min(subtotal, Math.round((subtotal * val) / 100))
        : Math.min(subtotal, Math.round(val));

    res.json({
      valid: true,
      code: cleanCode,
      discount,
      message: `Coupon ${cleanCode} applied (₹${discount.toLocaleString('en-IN')} off).`,
    });
  })
);
