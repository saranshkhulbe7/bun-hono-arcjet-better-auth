// src/routes/admin.ts
import { Hono } from 'hono';
import { ApiResponse } from '../utils/api/ApiResponse';
import { arcjetGuard, gateStrict, requireMutationHeader } from '../auth/arcjet';

export function adminRouter() {
  const app = new Hono();

  // Guard entire admin router with strict gate
  app.use('*', arcjetGuard(gateStrict));

  app.get('/api/admin/health', (c) => c.json(new ApiResponse(200, { ok: true })));

  app.post('/api/admin/ban-user', async (c) => {
    if (!requireMutationHeader(c)) return c.json({ message: 'Missing anti-CSRF header' }, 400);
    const body = await c.req.json().catch(() => ({}));
    // …perform side effect…
    return c.json(new ApiResponse(200, { banned: body?.userId ?? 'unknown' }, 'user banned'));
  });

  return app;
}
