import type { z } from "zod";
import { membershipSchema } from "../membership-schema.ts";

export type Membership = z.infer<typeof membershipSchema>;
