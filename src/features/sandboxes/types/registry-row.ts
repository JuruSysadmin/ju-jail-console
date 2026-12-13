export type SandboxRowSql = {
  id: string;
  template_id: string;
  team_slug: string;
  principal_id: string;
  user_issuer: string;
  user_subject: string;
  state: "running" | "stopped";
  expires_at: string | null;
  created_at: string;
  stopped_at: string | null;
};
