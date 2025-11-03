import mongoose, { type ClientSession } from 'mongoose';

type TransactionCallback<T = void> = (session: ClientSession) => Promise<T>;

function isClientSession(x: any): x is ClientSession {
  return !!x && typeof x.endSession === 'function' && typeof x.inTransaction === 'function';
}

export const runInTransaction = async <T>(cb: TransactionCallback<T>): Promise<T> => {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await cb(session);
    });
    return result;
  } catch (err) {
    console.error('Transaction aborted:', err);
    throw err;
  } finally {
    await session.endSession();
  }
};

export async function withTxn<T>(maybeSession: ClientSession | unknown | null | undefined, cb: (session: ClientSession) => Promise<T>): Promise<T> {
  if (isClientSession(maybeSession)) {
    return cb(maybeSession);
  }
  return runInTransaction(cb);
}
