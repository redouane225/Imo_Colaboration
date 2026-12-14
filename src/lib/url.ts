/**
 * Resolves the public base URL used in absolute links (invitation links).
 *
 * Priority: explicit APP_URL, then Vercel's stable production domain, then the
 * incoming request host (local development and self-hosted deployments).
 * Per-deployment preview URLs must never be used, because they change on every
 * deploy and are not the address students are told to use.
 */
export function canonicalBaseUrl(input: {
  appUrl?: string | null;
  vercelProductionUrl?: string | null;
  proto: string;
  host: string;
}): string {
  const withProtocol = (value: string) => {
    const trimmed = value.trim().replace(/\/+$/, "");
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  if (input.appUrl) return withProtocol(input.appUrl);
  if (input.vercelProductionUrl) return withProtocol(input.vercelProductionUrl);
  return `${input.proto}://${input.host}`;
}
