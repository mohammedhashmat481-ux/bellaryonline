import { Router } from 'express';
import { requireAuth, requireRole } from '../../lib/auth';
import { authRouter } from '../../modules/auth/auth.routes';
import { catalogRouter } from '../../modules/catalog/catalog.routes';
import { ordersRouter } from '../../modules/orders/orders.routes';
import { bookingsRouter } from '../../modules/bookings/bookings.routes';
import { returnsRouter } from '../../modules/returns/returns.routes';
import { uploadsRouter } from '../../modules/uploads/uploads.routes';
import { adminDashboardRouter } from '../../modules/admin/dashboard.routes';
import { adminProductsRouter } from '../../modules/admin/products.routes';
import { adminCategoriesRouter } from '../../modules/admin/categories.routes';
import { adminOrdersRouter } from '../../modules/admin/orders.routes';
import { adminOpsRouter } from '../../modules/admin/operations.routes';
import { adminReportsRouter } from '../../modules/admin/reports.routes';

export const v1Router = Router();

// Never publicly cache private, auth, admin, or transactional endpoints
v1Router.use((req, res, next) => {
  if (
    req.path.startsWith('/admin') ||
    req.path.startsWith('/auth') ||
    req.path.startsWith('/orders') ||
    req.path.startsWith('/bookings') ||
    req.path.startsWith('/returns') ||
    req.method !== 'GET'
  ) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  }
  next();
});

v1Router.get('/status', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.json({
    apiVersion: 'v1',
    store: 'Bellary Online',
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    modules: [
      'auth',
      'categories',
      'products',
      'home-ads',
      'services',
      'settings',
      'coupons',
      'cart',
      'orders',
      'offers',
      'bookings',
      'returns',
      'delivery',
      'admin',
    ],
  });
});

v1Router.use(authRouter);
v1Router.use(catalogRouter);
v1Router.use(ordersRouter);
v1Router.use(bookingsRouter);
v1Router.use(returnsRouter);
v1Router.use(uploadsRouter);

const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('ADMIN', 'STAFF'));
adminRouter.use(adminDashboardRouter);
adminRouter.use(adminProductsRouter);
adminRouter.use(adminCategoriesRouter);
adminRouter.use(adminOrdersRouter);
adminRouter.use(adminOpsRouter);
adminRouter.use(adminReportsRouter);

v1Router.use('/admin', adminRouter);
