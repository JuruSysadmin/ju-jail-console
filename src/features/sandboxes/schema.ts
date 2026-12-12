import { z } from "zod";

export const sandboxIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9._~-]+$/, "id de sandbox inválido");

export const workspacePathSchema = z
  .string()
  .trim()
  .min(1)
  .max(512)
  .refine(
    (path) => !path.includes("\0") && !path.split("/").includes(".."),
    "path não pode conter '..' nem NUL",
  );

export const createSandboxBodySchema = z.strictObject({
  ttlSeconds: z.coerce
    .number()
    .int("TTL deve ser inteiro")
    .min(30, "TTL mínimo: 30 segundos")
    .max(3600, "TTL máximo: 3600 segundos")
    .default(300),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export const execBodySchema = z.strictObject({
  executable: z.string().trim().min(1).max(512),
  args: z.array(z.string().max(4096)).max(64).default([]),
  cwd: z.string().trim().min(1).max(512).optional(),
  env: z
    .array(
      z.strictObject({
        name: z.enum(["LANG", "LC_ALL", "TERM", "TZ"]),
        value: z.string().max(1024),
      }),
    )
    .max(4)
    .optional(),
  timeoutMs: z.coerce.number().int().min(1).max(120_000).optional(),
});

export const writeFileBodySchema = z.strictObject({
  path: workspacePathSchema,
  contents: z.string().max(1_048_576),
  encoding: z.enum(["utf8", "base64"]).default("utf8"),
});
