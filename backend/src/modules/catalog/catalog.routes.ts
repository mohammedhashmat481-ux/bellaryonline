import { Router } from 'express';
import { prisma } from '../../lib/prisma';

export const catalogRouter = Router();

catalogRouter.get('/categories', async (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        imageUrl: true,
        aspectRatio: true,
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });
    res.json({ categories });
  } catch (err) {
    res.status(503).json({
      error: 'DATABASE_UNAVAILABLE',
      message: 'Connect DATABASE_URL in backend/.env to load live categories from PostgreSQL.',
    });
  }
});

catalogRouter.get('/products', async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(48, Math.max(1, Number(req.query.limit || 20)));
  const categorySlug = typeof req.query.category === 'string' ? req.query.category : undefined;
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popularity';

  const where = {
    isActive: true,
    ...(categorySlug && categorySlug !== 'all' ? { category: { slug: categorySlug } } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { shortSummary: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const orderBy =
    sort === 'price_asc'
      ? { basePrice: 'asc' as const }
      : sort === 'price_desc'
      ? { basePrice: 'desc' as const }
      : sort === 'rating'
      ? { ratingAvg: 'desc' as const }
      : sort === 'newest'
      ? { createdAt: 'desc' as const }
      : { ratingCount: 'desc' as const };

  try {
    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          slug: true,
          sku: true,
          name: true,
          shortSummary: true,
          basePrice: true,
          salePrice: true,
          ratingAvg: true,
          ratingCount: true,
          isTrending: true,
          isNewArrival: true,
          isFeatured: true,
          category: { select: { slug: true, name: true, aspectRatio: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true, alt: true } },
          variants: { where: { isActive: true }, select: { id: true, stockQty: true } },
        },
      }),
    ]);

    res.json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items,
    });
  } catch {
    res.status(503).json({
      error: 'DATABASE_UNAVAILABLE',
      message: 'Connect DATABASE_URL in backend/.env to load live products from PostgreSQL.',
    });
  }
});

catalogRouter.get('/products/:slug', async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: { select: { slug: true, name: true, aspectRatio: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true } },
        priceHistory: {
          where: { recordedAt: { gte: thirtyDaysAgo } },
          orderBy: { price: 'asc' },
          take: 1,
        },
        reviews: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });

    if (!product || !product.isActive) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Product not found.' });
      return;
    }

    res.json({
      product,
      prior30DayLowestPrice: product.priceHistory[0]?.price ?? product.basePrice,
    });
  } catch {
    res.status(503).json({
      error: 'DATABASE_UNAVAILABLE',
      message: 'Connect DATABASE_URL in backend/.env to load product details from PostgreSQL.',
    });
  }
});
