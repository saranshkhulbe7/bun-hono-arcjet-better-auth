import mongoose, { Schema, Query } from 'mongoose';

/** Update helpers to enforce validators on */
const UPDATE_HELPERS = ['update', 'updateOne', 'updateMany', 'findOneAndUpdate', 'findByIdAndUpdate', 'replaceOne', 'findOneAndReplace'] as const;

/**
 * Global plugin that:
 *  1) Validates docs on insertMany.
 *  2) Forces runValidators/context on update helpers.
 *  3) Wraps bulkWrite to pre-validate inserts/replaces and upsert-inserts ($setOnInsert),
 *     and injects per-op validator options. Falls back to collection.bulkWrite safely.
 */
export function unifiedValidationPlugin(schema: Schema): void {
  // 1) Validate insertMany docs with full Mongoose validation
  schema.pre('insertMany', function (next, docs: Record<string, unknown>[]) {
    const Model = this as mongoose.Model<any>;
    Promise.all(docs.map((doc) => new Model(doc).validate()))
      .then(() => next())
      .catch(next);
  });

  // 2) Enforce runValidators + context on update helpers
  function setRunValidators(this: Query<any, any>, next: () => void) {
    this.setOptions({ runValidators: true, context: 'query' });
    next();
  }
  UPDATE_HELPERS.forEach((method) => {
    schema.pre(method, setRunValidators);
  });

  // 3) Patch bulkWrite: validate & inject options, then call a safe executor
  const origBulkWrite = (schema.statics as any).bulkWrite;

  (schema.statics as any).bulkWrite = async function (operations: any[], options?: any) {
    const Model = this as mongoose.Model<any>;

    // ---- Pre-validation pass ----
    const validations: Promise<unknown>[] = [];

    const patchedOps = operations.map((op) => {
      const kind = Object.keys(op)[0]; // insertOne | updateOne | updateMany | replaceOne | deleteOne | deleteMany ...
      const body = (op as any)[kind];

      // Validate direct inserts / replaces
      if (kind === 'insertOne' && body?.document) {
        validations.push(new Model(body.document).validate());
      } else if (kind === 'replaceOne' && body?.replacement) {
        validations.push(new Model(body.replacement).validate());
        body.options = { ...(body.options || {}), runValidators: true, context: 'query' };
      }

      // For updates, inject validator flags
      if (kind === 'updateOne' || kind === 'updateMany') {
        body.options = { ...(body.options || {}), runValidators: true, context: 'query' };

        // If this is an upsert that would INSERT via $setOnInsert, validate that doc too
        const isUpsert = !!body?.upsert || !!body?.options?.upsert;
        const updateDoc = body?.update || body?.updateOne || body?.updateMany || body?.replacement || {};
        const setOnInsert = updateDoc?.$setOnInsert;
        if (isUpsert && setOnInsert && typeof setOnInsert === 'object') {
          validations.push(new Model(setOnInsert).validate());
        }
      }

      // Handle findOneAnd* variants in bulk (rare, but support if used)
      if (kind === 'findOneAndUpdate' || kind === 'findOneAndReplace') {
        body.options = { ...(body.options || {}), runValidators: true, context: 'query' };
        const isUpsert = !!body?.upsert || !!body?.options?.upsert;
        const updateDoc = body?.update || body?.replacement || {};
        const setOnInsert = updateDoc?.$setOnInsert;
        if (isUpsert && setOnInsert && typeof setOnInsert === 'object') {
          validations.push(new Model(setOnInsert).validate());
        }
      }

      return op;
    });

    await Promise.all(validations);

    // ---- Safe execution ----
    // Prefer the original (if present), otherwise fall back to the native collection bulkWrite
    if (typeof origBulkWrite === 'function') {
      return origBulkWrite.call(this, patchedOps, options);
    }

    // Always available on a compiled model:
    const coll = (this as any).collection;
    if (coll && typeof coll.bulkWrite === 'function') {
      return coll.bulkWrite(patchedOps, options);
    }

    // Last resort: throw explicit error (should never happen on real models)
    throw new Error('bulkWrite is not available on this model or its collection.');
  };
}
