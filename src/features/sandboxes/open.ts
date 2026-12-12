import { Sandbox } from "@ju-jail2/sdk";
import { resolveClientOptions } from "@/features/auth";
import { sandboxIdSchema } from "./schema";

export async function openSandbox(id: string): Promise<Sandbox> {
  const sandboxId = sandboxIdSchema.parse(id);
  const client = await resolveClientOptions();
  return Sandbox.get(sandboxId, client);
}
