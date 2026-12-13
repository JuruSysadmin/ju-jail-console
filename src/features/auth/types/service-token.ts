import type { z } from "zod";
import { serviceTokenSchema } from "../service-token-schema.ts";

export type ServiceToken = z.infer<typeof serviceTokenSchema>;
