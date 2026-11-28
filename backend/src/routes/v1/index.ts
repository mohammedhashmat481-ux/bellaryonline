import { Router } from 'express';
import { catalogRouter } from '../../modules/catalog/catalog.routes';
import { ordersRouter } from '../../modules/orders/orders.routes';
import { bookingsRouter } from '../../modules/bookings/bookings.routes';
import { returnsRouter } from '../../modules/returns/returns.routes';

export const v1Router = Router();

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
      'cart',
      'orders',
      'offers',
      'bookings',
      'returns',
      'delivery',
    ],
  });
});

// Never publicly cache private/transactional endpoints
v1Router.use((req, res, next) => {
  if (
    req.path.startsWith('/orders') ||
    req.path.startsWith('/bookings') ||
    req.path.startsWith('/returns') ||
    req.method !== 'GET'
  ) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  }
  next();
});

v1Router.use(catalogRouter);
v1Router.use(ordersRouter);
v1Router.use(bookingsRouter);
v1Router.use(returnsRouter);
