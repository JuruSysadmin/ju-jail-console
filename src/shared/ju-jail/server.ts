import { JuJailError, Sandbox } from "@ju-jail2/sdk";
import type { ClientOptions, ErrorKind } from "@ju-jail2/sdk";
import { ZodError } from "zod";
import { AccessError } from "@/features/auth/authorization";
import { InvalidJsonBody } from "@/shared/http";
import type { SandboxSnapshot, SerializedError } from "./types";

export type { SandboxSnapshot, SerializedError };

export function serializeError(cause: unknown): SerializedError {
  if (cause instanceof JuJailError) {
    return {
      message: cause.message,
      kind: cause.kind,
      outcomeUnknown: cause.outcomeUnknown,
      ...(cause.code !== undefined && { code: cause.code }),
      ...(cause.status !== undefined && { status: cause.status }),
      ...(cause.requestId !== undefined && { requestId: cause.requestId }),
      ...(cause.retryAfterSeconds !== undefined && {
        retryAfterSeconds: cause.retryAfterSeconds,
      }),
      ...(cause.idempotencyKey !== undefined && {
        idempotencyKey: cause.idempotencyKey,
      }),
    };
  }
  if (!(cause instanceof Error)) {
    throw new TypeError("serializeError requires Error");
  }
  return {
    message: cause.message,
    kind: "unknown",
    outcomeUnknown: false,
  };
}

const HTTP_STATUS_BY_KIND: Record<ErrorKind | "unknown", number> = {
  capacity: 503,
  not_found: 404,
  timeout: 504,
  cancelled: 499,
  cleanup_pending: 202,
  limit: 413,
  transport: 502,
  indeterminate: 500,
  protocol: 502,
  http: 502,
  unknown: 500,
};

export function httpStatusFor(kind: ErrorKind | "unknown"): number {
  return HTTP_STATUS_BY_KIND[kind];
}

function httpStatusForCause(cause: JuJailError): number {
  if (cause.status !== undefined) {
    return cause.status;
  }
  return httpStatusFor(cause.kind);
}

export function errorResponse(cause: unknown): Response {
  if (cause instanceof InvalidJsonBody) {
    return Response.json(
      {
        ok: false,
        error: {
          kind: "invalid_request",
          message: cause.message,
          outcomeUnknown: false,
        },
      },
      { status: 400 },
    );
  }
  if (cause instanceof AccessError) {
    return Response.json(
      {
        ok: false,
        error: {
          kind: cause.status === 503 ? "directory_unavailable" : "unauthorized",
          message: cause.message,
          outcomeUnknown: false,
        },
      },
      { status: cause.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (cause instanceof ZodError) {
    const messages = cause.issues
      .map((issue) => issue.message)
      .filter((message) => message.length > 0);
    if (messages.length === 0) {
      throw new TypeError("ZodError sem mensagens");
    }
    return Response.json(
      {
        ok: false,
        error: {
          message: messages.join("; "),
          kind: "unknown" as const,
          outcomeUnknown: false,
          issues: cause.issues,
        },
      },
      { status: 400 },
    );
  }
  if (cause instanceof JuJailError) {
    return Response.json(
      { ok: false, error: serializeError(cause) },
      { status: httpStatusForCause(cause) },
    );
  }
  const error = serializeError(cause);
  return Response.json(
    { ok: false, error },
    { status: httpStatusFor(error.kind) },
  );
}

export function snapshotOf(sandbox: Sandbox): SandboxSnapshot {
  return {
    id: sandbox.id,
    state: sandbox.state,
    ...(sandbox.expiresAt !== undefined && { expiresAt: sandbox.expiresAt }),
  };
}

export async function withSandbox<T>(
  fn: (sandbox: Sandbox) => Promise<T>,
  options: { client: ClientOptions },
): Promise<{ result: T; sandbox: SandboxSnapshot; cleanupError?: SerializedError }> {
  const sandbox = await Sandbox.create({
    ...options.client,
    templateId: "base",
    ttlSeconds: 60,
  });
  let cleanupError: SerializedError | undefined;
  try {
    const result = await fn(sandbox);
    try {
      await sandbox.stop();
    } catch (cause) {
      cleanupError = serializeError(cause);
    }
    return {
      result,
      sandbox: snapshotOf(sandbox),
      ...(cleanupError ? { cleanupError } : {}),
    };
  } catch (cause) {
    try {
      await sandbox.stop();
    } catch {
      /* stop after failure is best-effort */
    }
    throw cause;
  }
}

export function guestWorkspacePath(fileName: string): string {
  return `/run/ju-jail-files/workspace/${fileName}`;
}
