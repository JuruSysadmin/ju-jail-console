import type { AccessIdentity } from "./types/access-identity.ts";

export declare function accessVerifier(): (
  assertion: string | undefined | null,
) => Promise<AccessIdentity | null>;
