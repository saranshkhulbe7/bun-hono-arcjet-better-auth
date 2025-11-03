// src/routes/index.ts
import { Hono } from 'hono';
import { ApiResponse } from '../utils/api/ApiResponse';
import { publicRouter } from './public';
import { adminRouter } from './admin';

export const routes = (auth?: any) => {
  const app = new Hono();

  // Health
  app.get('/health-check', (c) => c.json(new ApiResponse(200, { status: 'api working, live and kicking!' })));

  // Example: server-side session read (via Better Auth)
  app.get('/api/me', async (c) => {
    if (!auth) return c.json(new ApiResponse(500, null, 'auth not initialized'));
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    return c.json(new ApiResponse(200, { session }));
  });

  // Mount sub-routers
  app.route('/', publicRouter());
  app.route('/', adminRouter());

  return app;
};

export type AppType = ReturnType<typeof routes>;
