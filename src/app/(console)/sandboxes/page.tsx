import { Suspense } from "react";
import { SandboxListPage } from "@/features/sandboxes";

export default function SandboxesPage() {
  return (
    <Suspense fallback={null}>
      <SandboxListPage />
    </Suspense>
  );
}
