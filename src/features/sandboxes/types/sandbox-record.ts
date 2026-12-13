export type SandboxRecord = {
  id: string;
  templateId: string;
  teamSlug: string;
  principalId: string;
  userIssuer: string;
  userSubject: string;
  state: "running" | "stopped";
  expiresAt: string | null;
  createdAt: string;
  stoppedAt: string | null;
};

export type SandboxRow = {
  id: string;
  templateId: string;
  state: "running" | "stopped";
  expiresAt: string | null;
  createdAt: string;
  stoppedAt: string | null;
};

export type SandboxStateFilter = "all" | "running" | "stopped";

export type CreatedSandbox = {
  id: string;
  templateId: string;
  state: string;
  expiresAt?: string;
};
