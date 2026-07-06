import { z } from 'zod';

export const channelPrefsSchema = z.object({
  inApp: z.boolean(),
  email: z.boolean(),
  sms: z.boolean(),
});

export const notificationPreferencesSchema = z.object({
  defaults: channelPrefsSchema.optional(),
  overrides: z.record(z.string(), channelPrefsSchema.partial()).optional(),
});
