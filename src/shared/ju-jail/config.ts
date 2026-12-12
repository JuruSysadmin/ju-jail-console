export function juJailBaseUrl(): string {
  const input = process.env.JU_JAIL_BASE_URL;
  if (!input) throw new Error("Configure JU_JAIL_BASE_URL.");
  const url = new URL(input);
  if (url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("JU_JAIL_BASE_URL precisa ser uma origem HTTPS.");
  }
  return url.origin;
}
