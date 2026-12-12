import { z } from "zod";

export class InvalidJsonBody extends Error {}

export async function parseJsonBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new InvalidJsonBody("Envie um corpo JSON válido.");
  }
  return schema.parse(body);
}
