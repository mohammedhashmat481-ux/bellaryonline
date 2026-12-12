import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { asyncHandler, HttpError, paramStr } from '../../lib/http';
import { requireRole } from '../../lib/auth';
import { logAudit } from './audit';

export const adminCategoriesRouter = Router();

const categorySchema = z.object({
  name: z.string().min(2, 'Category name is required'),
  slug: z.string().optional(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  aspectRatio: z.enum(['1:1', '4:5']).default('4:5'),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

adminCategoriesRouter.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { products: { where: { archivedAt: null } } } },
      },
    });
    res.json({
      categories: categories.map((c) => ({
        ...c,
        productCount: c._count.products,
      })),
    });
  })
);

adminCategoriesRouter.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const data = categorySchema.parse(req.body);
    const slug = toSlug(data.slug?.trim() || data.name);
    const created = await prisma.category.create({
      data: {
        name: data.name.trim(),
        slug,
        description: data.description?.trim() || null,
        imageUrl: data.imageUrl?.trim() || null,
        aspectRatio: data.aspectRatio,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
    });
    await logAudit(prisma, req, 'CATEGORY_CREATED', 'Category', created.id, { name: created.name });
    res.status(201).json({ category: created });
  })
);

adminCategoriesRouter.put(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const data = categorySchema.parse(req.body);
    const slug = toSlug(data.slug?.trim() || data.name);
    const category = await prisma.category.findUnique({ where: { id: paramStr(req.params.id) } });
    if (!category) throw new HttpError(404, 'NOT_FOUND', 'Category not found.');
    const updated = await prisma.category.update({
      where: { id: paramStr(req.params.id) },
      data: {
        name: data.name.trim(),
        slug,
        description: data.description?.trim() || null,
        imageUrl: data.imageUrl?.trim() || null,
        aspectRatio: data.aspectRatio,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
    });
    await logAudit(prisma, req, 'CATEGORY_UPDATED', 'Category', updated.id, { name: updated.name });
    res.json({ category: updated });
  })
);

adminCategoriesRouter.post(
  '/categories/reorder',
  asyncHandler(async (req, res) => {
    const { orderedIds } = z.object({ orderedIds: z.array(z.string().min(1)) }).parse(req.body);
    await prisma.$transaction(
      orderedIds.map((id, idx) =>
        prisma.category.update({ where: { id }, data: { sortOrder: idx } })
      )
    );
    res.json({ ok: true });
  })
);

adminCategoriesRouter.delete(
  '/categories/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = paramStr(req.params.id);
    const count = await prisma.product.count({
      where: { categoryId: id, archivedAt: null },
    });
    if (count > 0) {
      throw new HttpError(
        409,
        'CATEGORY_IN_USE',
        `Cannot delete this category because ${count} product(s) are assigned to it. Move or archive those products first.`
      );
    }
    await prisma.category.delete({ where: { id } });
    await logAudit(prisma, req, 'CATEGORY_DELETED', 'Category', id);
    res.json({ deleted: true });
  })
);
