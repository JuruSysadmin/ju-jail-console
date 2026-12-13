import { z } from "zod";

export const credentialRefPattern = /^[a-z0-9_-]{1,64}$/;

export const membershipSchema = z.object({
  team_slug: z.string(),
  role: z.enum(["owner", "member"]),
  principal_id: z.string(),
  credential_ref: z.string().regex(credentialRefPattern),
});
