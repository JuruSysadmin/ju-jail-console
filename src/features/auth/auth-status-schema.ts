import { z } from "zod";

export const authStatusSchema = z.object({
  identity: z.object({
    issuer: z.string().min(1),
    subject: z.string().min(1),
    email: z.string().min(1).optional(),
  }),
  membership: z
    .object({
      team: z.string().min(1),
      role: z.string().min(1),
      principal: z.string().min(1),
    })
    .nullable(),
});
