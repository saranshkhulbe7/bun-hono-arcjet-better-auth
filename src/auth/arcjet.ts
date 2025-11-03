// src/auth/arcjet.ts
import arcjet, { detectBot, shield, tokenBucket } from '@arcjet/bun';
import { env } from 'bun';
import type { Context, Next } from 'hono';

const KEY = env.ARCJET_KEY!;
if (!KEY) throw new Error('ARCJET_KEY missing');

// Base Arcjet with shield
const ajCore = arcjet({
  key: KEY,
  rules: [shield({ mode: 'LIVE' })],
});

// ---------- Reusable “SDK” gates ----------

/** Lax read gate: friendly limits for read endpoints */
export const gateLax = () =>
  ajCore
    .withRule(
      detectBot({
        mode: 'LIVE',
        allow: ['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW'],
      })
    )
    .withRule(
      tokenBucket({
        mode: 'LIVE',
        refillRate: 20, // +20 per 60s
        interval: 60,
        capacity: 60,
      })
    );

/** Strict write gate: tighter limits for write endpoints */
export const gateStrict = () =>
  ajCore
    .withRule(
      detectBot({
        mode: 'LIVE',
        allow: [], // block generic bots
      })
    )
    .withRule(
      tokenBucket({
        mode: 'LIVE',
        refillRate: 10,
        interval: 60,
        capacity: 20,
      })
    );

/** Signup gate: most restrictive for /auth/sign-up */
export const gateSignup = () =>
  ajCore
    .withRule(
      detectBot({
        mode: 'LIVE',
        allow: [],
      })
    )
    .withRule(
      tokenBucket({
        mode: 'LIVE',
        refillRate: 5,
        interval: 60,
        capacity: 10,
      })
    );

// ---------- Helpers ----------

/** Attach Arcjet to any Hono router/subrouter */
export function arcjetGuard(gateFactory: () => ReturnType<typeof ajCore.withRule>) {
  return async (c: Context, next: Next) => {
    const aj = gateFactory();
    const decision = await aj.protect(c.req.raw); // Bun SDK: only 1 argument
    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) return c.json({ message: 'Rate limited' }, 429);
      if (decision.reason.isBot()) return c.json({ message: 'No bots allowed' }, 403);
      return c.json({ message: 'Forbidden' }, 403);
    }
    return next();
  };
}

/**
 * Minimal anti-CSRF measure for mutations:
 * require a non-simple header so browser must preflight.
 * (Use with strict CORS + credentials.)
 */
export function requireMutationHeader(c: Context) {
  const hasCustomHeader = c.req.header('X-Requested-With') === 'XMLHttpRequest' || !!c.req.header('Authorization');
  return hasCustomHeader;
}
