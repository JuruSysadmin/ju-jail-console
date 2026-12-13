import { parseJsonBody } from "@/shared/http";
import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { openSandbox } from "./open";
import { workspacePathSchema, writeFileBodySchema } from "./schema";

export async function readSandboxFile(
  id: string,
  request: Request,
): Promise<Response> {
  try {
    const path = workspacePathSchema.parse(
      new URL(request.url).searchParams.get("path"),
    );
    const encodingParam = new URL(request.url).searchParams.get("encoding");
    if (
      encodingParam !== null &&
      encodingParam !== "base64" &&
      encodingParam !== "utf8"
    ) {
      throw new Error("encoding deve ser utf8 ou base64");
    }
    const encoding = encodingParam === null ? "utf8" : encodingParam;
    const sandbox = await openSandbox(id);
    const bytes = await sandbox.readFile(path);
    return Response.json(
      {
        ok: true,
        sandbox: snapshotOf(sandbox),
        file: {
          path,
          encoding,
          contents:
            encoding === "base64"
              ? bytes.toString("base64")
              : bytes.toString("utf8"),
          size: bytes.byteLength,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}

export async function writeSandboxFile(
  id: string,
  request: Request,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request, writeFileBodySchema);
    const contents =
      body.encoding === "base64"
        ? Buffer.from(body.contents, "base64")
        : body.contents;
    const sandbox = await openSandbox(id);
    await sandbox.writeFile(body.path, contents);
    return Response.json(
      {
        ok: true,
        sandbox: snapshotOf(sandbox),
        file: { path: body.path, encoding: body.encoding },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}
