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

export const templateIdSchema = z
  .string()
  .trim()
  .regex(/^[a-z][a-z0-9_-]{0,63}$/, "template_id inválido");

export const createSandboxBodySchema = z.strictObject({
  templateId: templateIdSchema,
  ttlSeconds: z.coerce
    .number()
    .int("TTL deve ser inteiro")
    .min(30, "TTL mínimo: 30 segundos")
    .max(300, "TTL máximo: 300 segundos"),
  vcpuCount: z.coerce.number().int().min(1).max(32).optional(),
  memoryMiB: z.coerce
    .number()
    .int()
    .min(128)
    .max(32768)
    .refine((value) => value % 128 === 0, "memoryMiB deve ser múltiplo de 128")
    .optional(),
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

export { apiErrorSchema } from "@/shared/http";

export const createSandboxResponseSchema = z.object({
  sandbox: z.object({
    id: sandboxIdSchema,
    templateId: templateIdSchema,
    state: z.string().min(1),
    expiresAt: z.string().min(1).optional(),
  }),
});

export const listSandboxesResponseSchema = z.object({
  sandboxes: z.array(
    z.object({
      id: sandboxIdSchema,
      templateId: templateIdSchema,
      state: z.enum(["running", "stopped"]),
      expiresAt: z.string().nullable(),
      createdAt: z.string().min(1),
      stoppedAt: z.string().nullable(),
    }),
  ),
});

export const listTemplatesResponseSchema = z.object({
  templates: z.array(
    z.object({
      id: templateIdSchema,
      label: z.string().min(1),
      description: z.string(),
      defaultTtlSeconds: z.number().int().positive(),
      vcpuCount: z.number().int().positive(),
      memoryMib: z.number().int().positive(),
      maxVcpuCount: z.number().int().positive(),
      maxMemoryMib: z.number().int().positive(),
      networking: z.boolean(),
    }),
  ),
});
