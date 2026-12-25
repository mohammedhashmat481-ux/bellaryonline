import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { asyncHandler, HttpError, paramStr } from '../../lib/http';
import { requireRole } from '../../lib/auth';
import { recordPriceIfChanged } from '../../lib/pricing';
import { serializeDecimals, toNumber } from '../../lib/serialize';
import { logAudit } from './audit';

export const adminProductsRouter = Router();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `product-${Date.now()}`;
}

async function generateUniqueSlug(base: string, excludeId?: string): Promise<string> {
  const clean = slugify(base);
  let candidate = clean;
  let suffix = 1;
  while (true) {
    const found = await prisma.product.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!found || found.id === excludeId) return candidate;
    suffix += 1;
    candidate = `${clean}-${suffix}`;
  }
}

const variantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().min(1, 'Variant SKU is required'),
  title: z.string().min(1, 'Variant title is required'),
  size: z.string().optional().nullable(),
  colorName: z.string().optional().nullable(),
  colorHex: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  price: z.number().nonnegative(),
  salePrice: z.number().nonnegative().nullable().optional(),
  costPrice: z.number().nonnegative().nullable().optional(),
  stockQty: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const productUpsertSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  slug: z.string().optional().nullable(),
  sku: z.string().min(2, 'SKU is required'),
  brand: z.string().optional().nullable(),
  categoryId: z.string().min(1, 'Category is required'),
  shortSummary: z.string().optional().nullable(),
  description: z.string().min(1, 'Description is required'),
  tags: z.array(z.string()).default([]),
  basePrice: z.number().positive('MRP / Base price must be greater than 0'),
  salePrice: z.number().positive().nullable().optional(),
  costPrice: z.number().nonnegative().nullable().optional(),
  saleStartsAt: z.string().nullable().optional(),
  saleEndsAt: z.string().nullable().optional(),
  stockQty: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  freeDelivery: z.boolean().default(false),
  deliveryCharge: z.number().min(0).nullable().optional(),
  codAvailable: z.boolean().default(true),
  returnable: z.boolean().default(true),
  returnWindowDays: z.number().int().min(0).default(7),
  returnShippingNote: z.string().optional().nullable(),
  warrantySummary: z.string().optional().nullable(),
  countryOfOrigin: z.string().optional().nullable(),
  importerDetails: z.string().optional().nullable(),
  weightGrams: z.number().int().min(0).nullable().optional(),
  taxInclusive: z.boolean().default(true),
  gstRate: z.number().min(0).max(28).default(0),
  hsnCode: z.string().max(20).optional().nullable(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isSponsored: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  images: z
    .array(z.object({ url: z.string().min(1), alt: z.string().optional() }))
    .default([]),
  variants: z.array(variantInputSchema).default([]),
  specs: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
  faqs: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
});

adminProductsRouter.get(
  '/products',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const categoryId = typeof req.query.category === 'string' ? req.query.category : '';
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const lowStockOnly = req.query.lowStock === '1';

    const where: Prisma.ProductWhereInput = {
      ...(categoryId && categoryId !== 'all' ? { categoryId } : {}),
      ...(status === 'active'
        ? { isActive: true, archivedAt: null }
        : status === 'draft'
        ? { isActive: false, archivedAt: null }
        : status === 'archived'
        ? { archivedAt: { not: null } }
        : { archivedAt: null }),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { sku: { contains: q, mode: 'insensitive' } },
              { brand: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const allMatching = await prisma.product.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        variants: { where: { isActive: true }, select: { id: true, stockQty: true } },
      },
    });

    const mapped = allMatching.map((p) => {
      const effectiveStock =
        p.variants.length > 0
          ? p.variants.reduce((sum, v) => sum + Math.max(0, v.stockQty), 0)
          : p.stockQty;
      return {
        ...serializeDecimals(p),
        effectiveStock,
        variantCount: p.variants.length,
        thumbnail: p.images[0]?.url || null,
      };
    });

    const filtered = lowStockOnly
      ? mapped.filter((p) => p.effectiveStock <= p.lowStockThreshold)
      : mapped;

    const total = filtered.length;
    const items = filtered.slice((page - 1) * limit, page * limit);

    res.json({
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      items,
    });
  })
);

adminProductsRouter.get(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({
      where: { id: paramStr(req.params.id) },
      include: {
        category: { select: { id: true, name: true, slug: true, aspectRatio: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: true,
      },
    });
    if (!product) {
      throw new HttpError(404, 'NOT_FOUND', 'Product not found.');
    }
    res.json({ product: serializeDecimals(product) });
  })
);

adminProductsRouter.post(
  '/products',
  asyncHandler(async (req, res) => {
    const data = productUpsertSchema.parse(req.body);
    const slug = await generateUniqueSlug(data.slug?.trim() || data.name);

    const existingSku = await prisma.product.findUnique({
      where: { sku: data.sku.trim() },
      select: { id: true },
    });
    if (existingSku) {
      throw new HttpError(409, 'DUPLICATE_SKU', `SKU "${data.sku}" is already used by another product.`);
    }

    const created = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.create({
        data: {
          name: data.name.trim(),
          slug,
          sku: data.sku.trim(),
          brand: data.brand?.trim() || null,
          categoryId: data.categoryId,
          shortSummary: data.shortSummary?.trim() || null,
          description: data.description.trim(),
          tags: data.tags,
          basePrice: data.basePrice,
          salePrice: data.salePrice ?? null,
          costPrice: data.costPrice ?? null,
          saleStartsAt: data.saleStartsAt ? new Date(data.saleStartsAt) : null,
          saleEndsAt: data.saleEndsAt ? new Date(data.saleEndsAt) : null,
          stockQty: data.stockQty,
          lowStockThreshold: data.lowStockThreshold,
          freeDelivery: data.freeDelivery,
          deliveryCharge: data.freeDelivery ? null : (data.deliveryCharge ?? null),
          codAvailable: data.codAvailable,
          returnable: data.returnable,
          returnWindowDays: data.returnWindowDays,
          returnShippingNote: data.returnShippingNote?.trim() || null,
          warrantySummary: data.warrantySummary?.trim() || null,
          countryOfOrigin: data.countryOfOrigin?.trim() || 'India',
          importerDetails: data.importerDetails?.trim() || null,
          weightGrams: data.weightGrams ?? null,
          taxInclusive: data.taxInclusive,
          gstRate: data.gstRate,
          hsnCode: data.hsnCode?.trim() || null,
          isActive: data.isActive,
          isFeatured: data.isFeatured,
          isTrending: data.isTrending,
          isBestSeller: data.isBestSeller,
          isNewArrival: data.isNewArrival,
          isSponsored: data.isSponsored,
          sortOrder: data.sortOrder,
          metaTitle: data.metaTitle?.trim() || null,
          metaDescription: data.metaDescription?.trim() || null,
          specs: data.specs as Prisma.InputJsonValue,
          faqs: data.faqs as Prisma.InputJsonValue,
          images: {
            create: data.images.map((img, idx) => ({
              url: img.url.trim(),
              alt: img.alt?.trim() || data.name.trim(),
              sortOrder: idx,
            })),
          },
        },
      });

      const activeProductPrice = data.salePrice ?? data.basePrice;
      await recordPriceIfChanged(tx, prod.id, null, activeProductPrice);

      for (const v of data.variants) {
        const createdVar = await tx.productVariant.create({
          data: {
            productId: prod.id,
            sku: v.sku.trim(),
            title: v.title.trim(),
            colorHex: v.colorHex || null,
            imageUrl: v.imageUrl || null,
            attributes: {
              ...(v.size ? { size: v.size } : {}),
              ...(v.colorName ? { color: v.colorName } : {}),
              ...(v.colorHex ? { colorHex: v.colorHex } : {}),
            },
            price: v.price,
            salePrice: v.salePrice ?? null,
            costPrice: v.costPrice ?? null,
            stockQty: v.stockQty,
            isActive: v.isActive,
          },
        });
        await recordPriceIfChanged(tx, prod.id, createdVar.id, v.salePrice ?? v.price);
      }

      await logAudit(tx, req, 'PRODUCT_CREATED', 'Product', prod.id, {
        name: prod.name,
        sku: prod.sku,
      });

      return tx.product.findUniqueOrThrow({
        where: { id: prod.id },
        include: { images: { orderBy: { sortOrder: 'asc' } }, variants: true },
      });
    });

    res.status(201).json({ product: serializeDecimals(created) });
  })
);

adminProductsRouter.put(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const id = paramStr(req.params.id);
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { variants: true },
    });
    if (!existing) {
      throw new HttpError(404, 'NOT_FOUND', 'Product not found.');
    }

    const data = productUpsertSchema.parse(req.body);
    const slug = await generateUniqueSlug(data.slug?.trim() || data.name, id);

    const skuClash = await prisma.product.findUnique({
      where: { sku: data.sku.trim() },
      select: { id: true },
    });
    if (skuClash && skuClash.id !== id) {
      throw new HttpError(409, 'DUPLICATE_SKU', `SKU "${data.sku}" is already used by another product.`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({ where: { productId: id } });

      const prod = await tx.product.update({
        where: { id },
        data: {
          name: data.name.trim(),
          slug,
          sku: data.sku.trim(),
          brand: data.brand?.trim() || null,
          categoryId: data.categoryId,
          shortSummary: data.shortSummary?.trim() || null,
          description: data.description.trim(),
          tags: data.tags,
          basePrice: data.basePrice,
          salePrice: data.salePrice ?? null,
          costPrice: data.costPrice ?? null,
          saleStartsAt: data.saleStartsAt ? new Date(data.saleStartsAt) : null,
          saleEndsAt: data.saleEndsAt ? new Date(data.saleEndsAt) : null,
          stockQty: data.stockQty,
          lowStockThreshold: data.lowStockThreshold,
          freeDelivery: data.freeDelivery,
          deliveryCharge: data.freeDelivery ? null : (data.deliveryCharge ?? null),
          codAvailable: data.codAvailable,
          returnable: data.returnable,
          returnWindowDays: data.returnWindowDays,
          returnShippingNote: data.returnShippingNote?.trim() || null,
          warrantySummary: data.warrantySummary?.trim() || null,
          countryOfOrigin: data.countryOfOrigin?.trim() || 'India',
          importerDetails: data.importerDetails?.trim() || null,
          weightGrams: data.weightGrams ?? null,
          taxInclusive: data.taxInclusive,
          gstRate: data.gstRate,
          hsnCode: data.hsnCode?.trim() || null,
          isActive: data.isActive,
          isFeatured: data.isFeatured,
          isTrending: data.isTrending,
          isBestSeller: data.isBestSeller,
          isNewArrival: data.isNewArrival,
          isSponsored: data.isSponsored,
          sortOrder: data.sortOrder,
          metaTitle: data.metaTitle?.trim() || null,
          metaDescription: data.metaDescription?.trim() || null,
          specs: data.specs as Prisma.InputJsonValue,
          faqs: data.faqs as Prisma.InputJsonValue,
          images: {
            create: data.images.map((img, idx) => ({
              url: img.url.trim(),
              alt: img.alt?.trim() || data.name.trim(),
              sortOrder: idx,
            })),
          },
        },
      });

      await recordPriceIfChanged(tx, prod.id, null, data.salePrice ?? data.basePrice);

      const keepIds = new Set(data.variants.map((v) => v.id).filter(Boolean) as string[]);
      for (const oldVar of existing.variants) {
        if (!keepIds.has(oldVar.id)) {
          const usedInOrders = await tx.orderItem.count({ where: { variantId: oldVar.id } });
          if (usedInOrders > 0) {
            await tx.productVariant.update({ where: { id: oldVar.id }, data: { isActive: false } });
          } else {
            await tx.productVariant.delete({ where: { id: oldVar.id } });
          }
        }
      }

      for (const v of data.variants) {
        const attrs = {
          ...(v.size ? { size: v.size } : {}),
          ...(v.colorName ? { color: v.colorName } : {}),
          ...(v.colorHex ? { colorHex: v.colorHex } : {}),
        };
        if (v.id && existing.variants.some((ev) => ev.id === v.id)) {
          const updatedVar = await tx.productVariant.update({
            where: { id: v.id },
            data: {
              sku: v.sku.trim(),
              title: v.title.trim(),
              colorHex: v.colorHex || null,
              imageUrl: v.imageUrl || null,
              attributes: attrs,
              price: v.price,
              salePrice: v.salePrice ?? null,
              costPrice: v.costPrice ?? null,
              stockQty: v.stockQty,
              isActive: v.isActive,
            },
          });
          await recordPriceIfChanged(tx, prod.id, updatedVar.id, v.salePrice ?? v.price);
        } else {
          const createdVar = await tx.productVariant.create({
            data: {
              productId: prod.id,
              sku: v.sku.trim(),
              title: v.title.trim(),
              colorHex: v.colorHex || null,
              imageUrl: v.imageUrl || null,
              attributes: attrs,
              price: v.price,
              salePrice: v.salePrice ?? null,
              costPrice: v.costPrice ?? null,
              stockQty: v.stockQty,
              isActive: v.isActive,
            },
          });
          await recordPriceIfChanged(tx, prod.id, createdVar.id, v.salePrice ?? v.price);
        }
      }

      await logAudit(tx, req, 'PRODUCT_UPDATED', 'Product', prod.id, {
        name: prod.name,
        sku: prod.sku,
      });

      return tx.product.findUniqueOrThrow({
        where: { id: prod.id },
        include: { images: { orderBy: { sortOrder: 'asc' } }, variants: true },
      });
    });

    res.json({ product: serializeDecimals(updated) });
  })
);

const quickPatchSchema = z.object({
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isSponsored: z.boolean().optional(),
  freeDelivery: z.boolean().optional(),
  codAvailable: z.boolean().optional(),
  stockQty: z.number().int().min(0).optional(),
  salePrice: z.number().positive().nullable().optional(),
});

adminProductsRouter.patch(
  '/products/:id/quick',
  asyncHandler(async (req, res) => {
    const patch = quickPatchSchema.parse(req.body);
    const existing = await prisma.product.findUnique({ where: { id: paramStr(req.params.id) } });
    if (!existing) {
      throw new HttpError(404, 'NOT_FOUND', 'Product not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id: existing.id },
        data: {
          ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
          ...(patch.isFeatured !== undefined ? { isFeatured: patch.isFeatured } : {}),
          ...(patch.isTrending !== undefined ? { isTrending: patch.isTrending } : {}),
          ...(patch.isBestSeller !== undefined ? { isBestSeller: patch.isBestSeller } : {}),
          ...(patch.isNewArrival !== undefined ? { isNewArrival: patch.isNewArrival } : {}),
          ...(patch.isSponsored !== undefined ? { isSponsored: patch.isSponsored } : {}),
          ...(patch.freeDelivery !== undefined
            ? {
                freeDelivery: patch.freeDelivery,
                ...(patch.freeDelivery ? { deliveryCharge: null } : {}),
              }
            : {}),
          ...(patch.codAvailable !== undefined ? { codAvailable: patch.codAvailable } : {}),
          ...(patch.stockQty !== undefined ? { stockQty: patch.stockQty } : {}),
          ...(patch.salePrice !== undefined ? { salePrice: patch.salePrice } : {}),
        },
      });

      if (patch.salePrice !== undefined) {
        const effective = patch.salePrice ?? toNumber(existing.basePrice);
        await recordPriceIfChanged(tx, prod.id, null, effective);
      }

      await logAudit(tx, req, 'PRODUCT_QUICK_UPDATED', 'Product', prod.id, patch);
      return prod;
    });

    res.json({ product: serializeDecimals(updated) });
  })
);

const bulkSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  action: z.enum([
    'activate',
    'deactivate',
    'freeDeliveryOn',
    'freeDeliveryOff',
    'feature',
    'unfeature',
    'archive',
  ]),
});

adminProductsRouter.post(
  '/products/bulk',
  asyncHandler(async (req, res) => {
    const { ids, action } = bulkSchema.parse(req.body);
    const data: Prisma.ProductUpdateManyMutationInput =
      action === 'activate'
        ? { isActive: true, archivedAt: null }
        : action === 'deactivate'
        ? { isActive: false }
        : action === 'freeDeliveryOn'
        ? { freeDelivery: true, deliveryCharge: null }
        : action === 'freeDeliveryOff'
        ? { freeDelivery: false }
        : action === 'feature'
        ? { isFeatured: true }
        : action === 'unfeature'
        ? { isFeatured: false }
        : { isActive: false, archivedAt: new Date() };

    const result = await prisma.product.updateMany({
      where: { id: { in: ids } },
      data,
    });

    await logAudit(prisma, req, `PRODUCT_BULK_${action.toUpperCase()}`, 'Product', ids.join(','), {
      count: result.count,
    });

    res.json({ updatedCount: result.count });
  })
);

adminProductsRouter.post(
  '/products/:id/duplicate',
  asyncHandler(async (req, res) => {
    const src = await prisma.product.findUnique({
      where: { id: paramStr(req.params.id) },
      include: { images: { orderBy: { sortOrder: 'asc' } }, variants: true },
    });
    if (!src) {
      throw new HttpError(404, 'NOT_FOUND', 'Product not found.');
    }

    const newSlug = await generateUniqueSlug(`${src.slug}-copy`);
    const newSku = `${src.sku}-COPY-${Math.floor(100 + Math.random() * 899)}`;

    const copy = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: `${src.name} (Copy)`,
          slug: newSlug,
          sku: newSku,
          brand: src.brand,
          tags: src.tags,
          shortSummary: src.shortSummary,
          description: src.description,
          categoryId: src.categoryId,
          basePrice: src.basePrice,
          salePrice: src.salePrice,
          costPrice: src.costPrice,
          stockQty: src.stockQty,
          lowStockThreshold: src.lowStockThreshold,
          freeDelivery: src.freeDelivery,
          deliveryCharge: src.deliveryCharge,
          codAvailable: src.codAvailable,
          returnable: src.returnable,
          returnWindowDays: src.returnWindowDays,
          returnShippingNote: src.returnShippingNote,
          warrantySummary: src.warrantySummary,
          countryOfOrigin: src.countryOfOrigin,
          importerDetails: src.importerDetails,
          weightGrams: src.weightGrams,
          taxInclusive: src.taxInclusive,
          gstRate: src.gstRate,
          hsnCode: src.hsnCode,
          isActive: false, // Draft copy by default
          specs: src.specs ?? [],
          faqs: src.faqs ?? [],
          images: {
            create: src.images.map((img, i) => ({
              url: img.url,
              alt: img.alt,
              sortOrder: i,
            })),
          },
        },
      });

      await recordPriceIfChanged(
        tx,
        created.id,
        null,
        toNumber(created.salePrice ?? created.basePrice)
      );

      for (const v of src.variants.filter((v) => v.isActive)) {
        const cv = await tx.productVariant.create({
          data: {
            productId: created.id,
            sku: `${v.sku}-COPY-${Math.floor(10 + Math.random() * 89)}`,
            title: v.title,
            colorHex: v.colorHex,
            imageUrl: v.imageUrl,
            attributes: v.attributes as Prisma.InputJsonValue,
            price: v.price,
            salePrice: v.salePrice,
            costPrice: v.costPrice,
            stockQty: v.stockQty,
            isActive: true,
          },
        });
        await recordPriceIfChanged(tx, created.id, cv.id, toNumber(cv.salePrice ?? cv.price));
      }

      await logAudit(tx, req, 'PRODUCT_DUPLICATED', 'Product', created.id, { sourceId: src.id });
      return created;
    });

    res.status(201).json({ product: serializeDecimals(copy) });
  })
);

adminProductsRouter.delete(
  '/products/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = paramStr(req.params.id);
    const prod = await prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!prod) {
      throw new HttpError(404, 'NOT_FOUND', 'Product not found.');
    }

    if (prod._count.orderItems > 0) {
      await prisma.product.update({
        where: { id },
        data: { isActive: false, archivedAt: new Date() },
      });
      await logAudit(prisma, req, 'PRODUCT_ARCHIVED', 'Product', id, {
        reason: 'Referenced in existing orders',
      });
      res.json({ archived: true, deleted: false });
      return;
    }

    await prisma.product.delete({ where: { id } });
    await logAudit(prisma, req, 'PRODUCT_DELETED', 'Product', id, { name: prod.name });
    res.json({ archived: false, deleted: true });
  })
);

// Dedicated Stock & Cost Price Inventory Management
adminProductsRouter.get(
  '/stock',
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const categoryId = typeof req.query.category === 'string' ? req.query.category : '';
    const stockFilter = typeof req.query.filter === 'string' ? req.query.filter : 'all';

    const products = await prisma.product.findMany({
      where: {
        archivedAt: null,
        ...(categoryId && categoryId !== 'all' ? { categoryId } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { sku: { contains: q, mode: 'insensitive' } },
                { brand: { contains: q, mode: 'insensitive' } },
                { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } },
              ],
            }
          : {}),
      },
      orderBy: [{ updatedAt: 'desc' }],
      select: {
        id: true,
        sku: true,
        name: true,
        brand: true,
        isActive: true,
        basePrice: true,
        salePrice: true,
        costPrice: true,
        stockQty: true,
        lowStockThreshold: true,
        updatedAt: true,
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
        variants: {
          where: { isActive: true },
          orderBy: { id: 'asc' },
          select: {
            id: true,
            sku: true,
            title: true,
            price: true,
            salePrice: true,
            costPrice: true,
            stockQty: true,
          },
        },
      },
    });

    const mapped = products.map((p) => {
      const hasVariants = p.variants.length > 0;
      const totalStock = hasVariants
        ? p.variants.reduce((sum, v) => sum + Math.max(0, v.stockQty), 0)
        : p.stockQty;
      const retailPrice = toNumber(p.salePrice ?? p.basePrice);
      const costPrice = p.costPrice !== null ? toNumber(p.costPrice) : null;

      const stockStatus =
        totalStock <= 0
          ? 'out'
          : totalStock <= p.lowStockThreshold
          ? 'low'
          : 'in';

      const retailValue = hasVariants
        ? p.variants.reduce(
            (sum, v) => sum + Math.max(0, v.stockQty) * toNumber(v.salePrice ?? v.price),
            0
          )
        : Math.max(0, p.stockQty) * retailPrice;

      const costValue = hasVariants
        ? p.variants.reduce((sum, v) => {
            const c = v.costPrice !== null ? toNumber(v.costPrice) : costPrice ?? 0;
            return sum + Math.max(0, v.stockQty) * c;
          }, 0)
        : Math.max(0, p.stockQty) * (costPrice ?? 0);

      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        brand: p.brand,
        isActive: p.isActive,
        category: p.category,
        imageUrl: p.images[0]?.url ?? null,
        basePrice: toNumber(p.basePrice),
        salePrice: p.salePrice !== null ? toNumber(p.salePrice) : null,
        costPrice,
        stockQty: p.stockQty,
        effectiveStock: totalStock,
        lowStockThreshold: p.lowStockThreshold,
        stockStatus,
        retailValue,
        costValue,
        updatedAt: p.updatedAt,
        variants: p.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          title: v.title,
          price: toNumber(v.price),
          salePrice: v.salePrice !== null ? toNumber(v.salePrice) : null,
          costPrice: v.costPrice !== null ? toNumber(v.costPrice) : null,
          stockQty: v.stockQty,
        })),
      };
    });

    const filtered = mapped.filter((item) => {
      if (stockFilter === 'low') return item.stockStatus === 'low';
      if (stockFilter === 'out') return item.stockStatus === 'out';
      if (stockFilter === 'in') return item.stockStatus === 'in';
      return true;
    });

    const summary = {
      totalProducts: mapped.length,
      totalUnits: mapped.reduce((s, i) => s + i.effectiveStock, 0),
      lowStockCount: mapped.filter((i) => i.stockStatus === 'low').length,
      outOfStockCount: mapped.filter((i) => i.stockStatus === 'out').length,
      totalRetailValue: mapped.reduce((s, i) => s + i.retailValue, 0),
      totalCostValue: mapped.reduce((s, i) => s + i.costValue, 0),
      missingCostCount: mapped.filter((i) => i.costPrice === null && i.variants.every((v) => v.costPrice === null)).length,
    };

    res.json({ items: filtered, summary });
  })
);

const stockUpdateSchema = z.object({
  stockQty: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  costPrice: z.number().nonnegative().nullable().optional(),
  variants: z
    .array(
      z.object({
        id: z.string().min(1),
        stockQty: z.number().int().min(0).optional(),
        costPrice: z.number().nonnegative().nullable().optional(),
      })
    )
    .optional(),
});

adminProductsRouter.patch(
  '/stock/:id',
  asyncHandler(async (req, res) => {
    const id = paramStr(req.params.id);
    const body = stockUpdateSchema.parse(req.body);

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'NOT_FOUND', 'Product not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          ...(body.stockQty !== undefined ? { stockQty: body.stockQty } : {}),
          ...(body.lowStockThreshold !== undefined ? { lowStockThreshold: body.lowStockThreshold } : {}),
          ...(body.costPrice !== undefined ? { costPrice: body.costPrice } : {}),
        },
      });

      if (body.variants && body.variants.length > 0) {
        for (const v of body.variants) {
          await tx.productVariant.updateMany({
            where: { id: v.id, productId: id },
            data: {
              ...(v.stockQty !== undefined ? { stockQty: v.stockQty } : {}),
              ...(v.costPrice !== undefined ? { costPrice: v.costPrice } : {}),
            },
          });
        }
      }
    });

    await logAudit(prisma, req, 'STOCK_UPDATED', 'Product', id, body);
    res.json({ ok: true });
  })
);
