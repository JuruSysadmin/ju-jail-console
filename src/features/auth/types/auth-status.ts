import type { z } from "zod";
import { authStatusSchema } from "../auth-status-schema.ts";

export type AuthStatus = z.infer<typeof authStatusSchema>;
