import { readFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import * as schema from "./schema.ts";
import type { D1QueryResponse } from "./types.ts";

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
  const dir = process.env.CREDENTIALS_DIRECTORY;
  if (!dir || !isAbsolute(dir)) {
    throw new Error("credentials directory unavailable");
  }
  const token = (await readFile(join(dir, "d1-reader"), "utf8")).trim();
  if (!token) throw new Error("missing runtime D1 credential");
  return token;
}

async function d1Http(
  sql: string,
  params: unknown[],
  method: "all" | "run" | "get" | "values",
): Promise<{ rows: unknown[] }> {
  const { accountId, databaseId } = d1Config();
  const token = await d1Token();
  const endpoint = method === "values" ? "raw" : "query";

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/${endpoint}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql, params }),
      signal: AbortSignal.timeout(5_000),
      redirect: "error",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`D1 ${endpoint} rejected (${response.status})`);
  }

  const data = (await response.json()) as D1QueryResponse;
  const batch = data.result === undefined ? undefined : data.result[0];
  if (!data.success || batch === undefined || !batch.success) {
    if (data.errors === undefined || data.errors.length === 0) {
      throw new Error("D1 query failed");
    }
    throw new Error(data.errors.map((error) => error.message).join("; "));
  }

  if (method === "run") {
    return { rows: [] };
  }

  if (batch.results === undefined) {
    return { rows: [] };
  }
  return {
    rows: batch.results.map((row) => Object.values(row)),
  };
}

export function d1() {
  return drizzle(d1Http, { schema });
}
