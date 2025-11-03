// src/routes/public.ts
import { Hono } from 'hono';
import { ApiResponse } from '../utils/api/ApiResponse';

// Public endpoints (reads)
export function publicRouter() {
  const app = new Hono();

  app.get('/api/ping', (c) => c.json(new ApiResponse(200, { pong: true })));

  app.get('/api/products', (c) =>
    c.json(
      new ApiResponse(200, {
        items: [
          { id: 'p1', name: 'Widget', price: 499 },
          { id: 'p2', name: 'Gadget', price: 899 },
        ],
      })
    )
  );

  return app;
}
