// src/db/connect.ts
import { MongoClient, Db } from 'mongodb';
import { dispatchError } from '../utils/errors/errorDispatcher';

export const dbState = { ready: false };

let _client: MongoClient | null = null;
let _db: Db | null = null;

export async function connectMongo(): Promise<{ client: MongoClient; db: Db }> {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI missing');

  // Reuse existing connection in dev/hot-reload
  if (_client && _db) {
    return { client: _client, db: _db };
  }

  const client = new MongoClient(uri, {
    // sensible defaults; tweak as needed
    maxPoolSize: 20,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 10_000,
  });

  try {
    await client.connect();

    // pick default DB from connection string OR override with env
    const dbNameFromUri = new URL(uri).pathname.replace(/^\//, '') || undefined;
    const dbName = process.env.MONGO_DB || dbNameFromUri || 'app';
    const db = client.db(dbName);

    // Basic health checks (similar to your mongoose.admin() flow)
    const admin = db.admin();
    const buildInfo = await admin.command({ buildInfo: 1 }).catch(() => null);
    if (buildInfo?.version) {
      console.log('MongoDB version:', buildInfo.version);
    }

    const serverStatus = await admin.command({ serverStatus: 1 }).catch(() => null);
    const isReplicaSet = !!serverStatus?.repl && !!(serverStatus as any)?.repl?.setName;
    console.log('Is replica set:', isReplicaSet, '— setName:', (serverStatus as any)?.repl?.setName);

    // Ping
    await db.command({ ping: 1 });

    _client = client;
    _db = db;
    dbState.ready = true;
    console.log('[DB] connected :', uri);

    // Attach some topology event listeners (not as rich as mongoose, but useful)
    // @ts-ignore – Bun type defs can be permissive here
    client.on?.('topologyClosed', () => {
      dbState.ready = false;
      dispatchError(new Error('Mongo topology closed'), { subsystem: 'MONGODB' });
    });
    // @ts-ignore
    client.on?.('serverDescriptionChanged', () => {
      // could inspect server types if desired
    });

    return { client, db };
  } catch (err) {
    try {
      await client.close();
    } catch {}
    dispatchError(err, { subsystem: 'MONGODB' });
    throw err;
  }
}

export function getMongoClient(): MongoClient {
  if (!_client) throw new Error('MongoClient not initialized. Call connectMongo() first.');
  return _client;
}

export function getDb(): Db {
  if (!_db) throw new Error('Db not initialized. Call connectMongo() first.');
  return _db;
}
