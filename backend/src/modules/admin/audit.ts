import { Prisma, PrismaClient } from '@prisma/client';
import { Request } from 'express';

type DbClient = PrismaClient | Prisma.TransactionClient;

export async function logAudit(
  db: DbClient,
  req: Request,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Record<string, unknown>
) {
  await db.auditLog.create({
    data: {
      actorId: req.user?.sub ?? null,
      actorRole: req.user?.role ?? null,
      action,
      entityType,
      entityId,
      metadata: (metadata ?? {}) as Prisma.InputJsonValue,
    },
  });
}
