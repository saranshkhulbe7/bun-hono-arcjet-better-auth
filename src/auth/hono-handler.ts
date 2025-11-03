// src/auth/hono-handler.ts
import type { Hono } from 'hono';
// or just `any` if types are noisy

export function mountAuth(app: Hono, auth: any) {
  // example:
  app.get('/auth/session', (c) => auth.api.getSession({ headers: c.req.raw.headers }).then((s: any) => c.json(s ?? null)));

  // …or if Better Auth provides a router/hono handler, mount it here
}
