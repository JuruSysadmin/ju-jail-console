import { defineConfig } from "drizzle-kit";

function requiredEnvironment(name: string): string {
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
    accountId: requiredEnvironment("D1_ACCOUNT_ID"),
    databaseId: requiredEnvironment("D1_DATABASE_ID"),
    token: requiredEnvironment("D1_TOKEN"),
  },
});
