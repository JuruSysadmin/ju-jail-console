import { SandboxWorkbench } from "@/features/sandboxes";

export default async function SandboxPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SandboxWorkbench id={id} />;
}
