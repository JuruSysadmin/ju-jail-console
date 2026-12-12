import { parseJsonBody } from "@/shared/http";
import { errorResponse, snapshotOf } from "@/shared/ju-jail";
import { openSandbox } from "./open";
import { execBodySchema } from "./schema";

export async function execSandbox(
  id: string,
  request: Request,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request, execBodySchema);
    const sandbox = await openSandbox(id);
    const result = await sandbox.runCommand(body.executable, body.args, {
      ...(body.cwd !== undefined && { cwd: body.cwd }),
      ...(body.env !== undefined && { env: body.env }),
      ...(body.timeoutMs !== undefined && { timeoutMs: body.timeoutMs }),
    });
    return Response.json(
      {
        ok: true,
        sandbox: snapshotOf(sandbox),
        result: {
          exitCode: result.exitCode,
          stdout: result.stdout.toString("base64"),
          stderr: result.stderr.toString("base64"),
          stdoutUtf8: result.stdout.toString("utf8"),
          stderrUtf8: result.stderr.toString("utf8"),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return errorResponse(cause);
  }
}
