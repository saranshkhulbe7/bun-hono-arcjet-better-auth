// src/index.ts
import { parsedEnv } from '../env';
import { createApp } from './app';
import { connectMongo, getDb, getMongoClient } from './db/connect';
import { createBetterAuth } from './auth/auth';

parsedEnv();

await connectMongo(); // ensure DB ready before creating Auth
const auth = createBetterAuth(getDb(), getMongoClient());

const app = createApp(auth);

export default {
  port: +(process.env.PORT || 4000),
  fetch: app.fetch,
};
