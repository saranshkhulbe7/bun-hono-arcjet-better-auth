// src/app.ts
import { Hono } from 'hono';
import { serveStatic } from 'hono/bun';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { poweredBy } from 'hono/powered-by';
import { prettyJSON } from 'hono/pretty-json';
import { secureHeaders } from 'hono/secure-headers';
import { prometheus } from '@hono/prometheus';

import { routes } from './routes';
import { errorHandler, notFound } from './middlewares';
import { dbState } from './db/connect';
import { dispatchError } from './utils/errors/errorDispatcher';

// Arcjet centralized
import { gateLax, gateStrict, gateSignup, arcjetGuard, requireMutationHeader } from './auth/arcjet';

export function createApp(auth?: any) {
  const app = new Hono();
  const { registerMetrics, printMetrics } = prometheus();
  const origins = process.env.ORIGINS?.split(',') ?? [];

  // 1) Global gate + try/catch
  app.use('*', async (c, next) => {
    try {
      if (!dbState.ready) return c.json({ error: 'Service temporarily unavailable' }, 503);
      await next();
    } catch (err) {
      dispatchError(err, { subsystem: 'HTTP_ROUTE', meta: { path: c.req.path, method: c.req.method } });
      c.error = err as Error;
      return errorHandler(c);
    }
  });

  // 2) Infra middlewares
  app.use(poweredBy());
  app.use(logger());
  app.use('*', registerMetrics);
  app.get('/metrics', printMetrics);

  app.use(secureHeaders());
  app.use(prettyJSON());
  app.use(
    '*',
    cors({
      origin: origins,
      credentials: true,
      allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      maxAge: 86400,
    })
  );

  // 3) Static
  app.use('/assets/*', serveStatic({ path: './assets' }));

  // 4) /auth/* protection
  app.use('/auth/*', async (c, next) => {
    const url = new URL(c.req.url);
    const isSignup = url.pathname.endsWith('/auth/sign-up');

    // Require non-simple header for mutations under /auth
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD' && c.req.method !== 'OPTIONS') {
      if (!requireMutationHeader(c)) return c.json({ message: 'Missing anti-CSRF header' }, 400);
    }

    const guard = arcjetGuard(isSignup ? gateSignup : gateStrict);
    return guard(c, next);
  });

  // 5) /api/* protection
  app.use('/api/*', async (c, next) => {
    const isRead = c.req.method === 'GET' || c.req.method === 'HEAD' || c.req.method === 'OPTIONS';
    if (isRead) {
      return arcjetGuard(gateLax)(c, next);
    }
    if (!requireMutationHeader(c)) return c.json({ message: 'Missing anti-CSRF header' }, 400);
    return arcjetGuard(gateStrict)(c, next);
  });

  // 6) Minimal Better-Auth session check
  if (auth) {
    app.get('/auth/session', (c) => auth.api.getSession({ headers: c.req.raw.headers }).then((s: any) => c.json(s ?? null)));
  }

  // 7) App routes (auth injected)
  app.route('/', routes(auth));

  // 8) Global error/404
  app.onError((_err, c) => errorHandler(c));
  app.notFound((c) => notFound(c));

  return app;
}
