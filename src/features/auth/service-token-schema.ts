import { z } from "zod";

export const serviceTokenSchema = z.strictObject({
  clientId: z.string().regex(/^[A-Za-z0-9_-]+\.access$/),
  clientSecret: z.string().min(1),
});
