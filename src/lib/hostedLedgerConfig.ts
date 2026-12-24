export function hostedLedgerConfig() {
  const url = process.env.STUDIO_SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = process.env.STUDIO_SUPABASE_SECRET_KEY?.trim();
  if (
    !url ||
    !key?.startsWith("sb_secret_") ||
    key.length <= "sb_secret_".length
  )
    return null;
  // Limit the credential destination to a Supabase project endpoint.
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)) return null;
  return { url, key };
}
