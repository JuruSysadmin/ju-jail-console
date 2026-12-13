import { Readable } from "node:stream";
import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { openSandbox } from "./open";
import { workspacePathSchema } from "./schema";

function downloadFileName(path: string): string {
  const segments = path.split("/").filter((segment) => segment.length > 0);
  const name = segments.at(-1);
  if (name === undefined) {
    throw new Error("path sem nome de arquivo");
  }
  return name;
}

export async function uploadSandboxFile(
  id: string,
  request: Request,
): Promise<Response> {
  try {
    const path = workspacePathSchema.parse(
      new URL(request.url).searchParams.get("path"),
    );
    const body = request.body;
    if (body === null) {
      return Response.json(
        {
          ok: false,
          error: {
            kind: "invalid_request",
            message: "Corpo binário exigido.",
            outcomeUnknown: false,
          },
        },
        { status: 400 },
      );
    }
    const sandbox = await openSandbox(id);
    const source = Readable.from(
      (async function* readBody() {
        const reader = body.getReader();
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) {
              return;
            }
            yield value;
          }
        } finally {
          reader.releaseLock();
        }
      })(),
    );
    await sandbox.upload(path, source);
    return Response.json(
      {
        ok: true,
        sandbox: snapshotOf(sandbox),
        file: { path, mode: "upload" },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}

export async function downloadSandboxFile(
  id: string,
  request: Request,
): Promise<Response> {
  try {
    const path = workspacePathSchema.parse(
      new URL(request.url).searchParams.get("path"),
    );
    const sandbox = await openSandbox(id);
    const chunks: Buffer[] = [];
    const { Writable } = await import("node:stream");
    const sink = new Writable({
      write(
        chunk: Buffer | string,
        _encoding: BufferEncoding,
        callback: (error?: Error | null) => void,
      ) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        callback();
      },
    });
    await sandbox.download(path, sink);
    const body = Buffer.concat(chunks);
    return new Response(body, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/octet-stream",
        "Content-Length": String(body.byteLength),
        "Content-Disposition": `attachment; filename="${downloadFileName(path)}"`,
        "X-Ju-Jail-Sandbox-Id": sandbox.id,
        "X-Ju-Jail-Sandbox-State": sandbox.state,
      },
    });
  } catch (cause) {
    return errorResponse(cause);
  }
}
