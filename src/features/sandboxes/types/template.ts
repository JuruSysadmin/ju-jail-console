export type SandboxTemplate = {
  id: string;
  label: string;
  description: string;
  defaultTtlSeconds: number;
  vcpuCount: number;
  memoryMib: number;
  maxVcpuCount: number;
  maxMemoryMib: number;
  networking: boolean;
};
