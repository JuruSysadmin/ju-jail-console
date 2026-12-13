import { defineConfig } from "drizzle-kit";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.length === 0) {
    throw new Error(`Configure ${name}.`);
  }
  return value;
}

export default defineConfig({
  schema: "./src/shared/d1/schema.ts",
  out: "./db/migrations",
  dialect: "sqlite",
  driver: "d1-http",
  dbCredentials: {
    accountId: requiredEnv("D1_ACCOUNT_ID"),
    databaseId: requiredEnv("D1_DATABASE_ID"),
    token: requiredEnv("D1_TOKEN"),
  },
});
