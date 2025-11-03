import { z } from 'zod';
import { createSchema, createModel, type IBaseDocument } from '../base';

export const xPollAvatarZod = z
  .object({
    _id: z.string().min(6),
    name: z.string().min(1),
    imageUrl: z.string().min(1),
    priority: z.number().int().min(0).max(100).nullable().optional(),
  })
  .strict();

export type XPollAvatar = z.infer<typeof xPollAvatarZod> & IBaseDocument;

const XPollAvatarSchema = createSchema<XPollAvatar>({
  _id: { type: String, required: true },
  name: { type: String, required: true },
  imageUrl: { type: String, required: true },
  priority: { type: Number, min: 0, max: 100, default: null },
});
XPollAvatarSchema.index({ priority: -1, name: 1 });

export const XPollAvatarModel = createModel<XPollAvatar>('XPollAvatar', XPollAvatarSchema);
