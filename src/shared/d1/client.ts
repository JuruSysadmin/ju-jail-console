import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { z } from "zod";
import * as schema from "./schema.ts";

const d1QueryResponseSchema = z.object({
  success: z.boolean(),
  errors: z.array(z.object({ message: z.string() })).optional(),
  result: z
    .array(
      z.object({
        success: z.boolean(),
        results: z.array(z.record(z.string(), z.unknown())).optional(),
      }),
    )
    .optional(),
});

const accountIdPattern = /^[0-9a-f]{32}$/;
const databaseIdPattern =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function d1Config() {
  const accountId = process.env.D1_ACCOUNT_ID;
  const databaseId = process.env.D1_DATABASE_ID;
  if (
    !accountId ||
    !accountIdPattern.test(accountId) ||
    !databaseId ||
    !databaseIdPattern.test(databaseId)
  ) {
    throw new Error("D1 is not configured");
  }
  return { accountId, databaseId };
}

async function d1Token(): Promise<string> {
  const directory = process.env.CREDENTIALS_DIRECTORY;
  if (!directory || !path.isAbsolute(directory)) {
    throw new Error("credentials directory unavailable");
  }
  const rawToken = await readFile(path.join(directory, "d1-reader"), "utf8");
  const token = rawToken.trim();
  if (!token) throw new Error("missing runtime D1 credential");
  return token;
}

async function postD1Query(input: {
  readonly accountId: string;
  readonly databaseId: string;
  readonly endpoint: string;
  readonly sql: string;
  readonly parameters: unknown[];
  readonly token: string;
}): Promise<Response> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${input.accountId}/d1/database/${input.databaseId}/${input.endpoint}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql: input.sql, params: input.parameters }),
      signal: AbortSignal.timeout(5000),
      redirect: "error",
      cache: "no-store",
    },
  );
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(
      `D1 ${input.endpoint} rejected (${String(response.status)})`,
    );
  }
  return response;
}

type D1Batch = NonNullable<
  ReturnType<typeof d1QueryResponseSchema.parse>["result"]
>[number];

function requireBatch(
  data: ReturnType<typeof d1QueryResponseSchema.parse>,
): D1Batch {
  const batch = data.result?.[0];
  if (data.success && batch?.success) return batch;
  if (data.errors === undefined || data.errors.length === 0) {
    throw new Error("D1 query failed");
  }
  throw new Error(data.errors.map((error) => error.message).join("; "));
}

function rowsFromBatch(
  batch: D1Batch,
  method: "all" | "run" | "get" | "values",
): { rows: unknown[] } {
  if (method === "run" || batch.results === undefined) {
    return { rows: [] };
  }
  return { rows: batch.results.map((row) => Object.values(row)) };
}

async function d1Http(
  sql: string,
  parameters: unknown[],
  method: "all" | "run" | "get" | "values",
): Promise<{ rows: unknown[] }> {
  const { accountId, databaseId } = d1Config();
  const token = await d1Token();
  const endpoint = method === "values" ? "raw" : "query";
  const response = await postD1Query({
    accountId,
    databaseId,
    endpoint,
    sql,
    parameters,
    token,
  });
  const data = d1QueryResponseSchema.parse(await response.json());
  return rowsFromBatch(requireBatch(data), method);
}

export function d1() {
  return drizzle(d1Http, { schema });
}
