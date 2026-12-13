import type { ErrorKind } from "@ju-jail2/sdk";
import type { ZodError } from "zod";

export type SerializedError = {
  message: string;
  kind: ErrorKind | "unknown";
  code?: string;
  status?: number;
  requestId?: string;
  retryAfterSeconds?: number;
  idempotencyKey?: string;
  outcomeUnknown: boolean;
  issues?: ZodError["issues"];
};

export type SandboxSnapshot = {
  id: string;
  state: string;
  expiresAt?: string;
};
