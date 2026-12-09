import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Never served from Next's fetch cache. For the admin dashboard. */
export const noStoreFetch: typeof fetch = (input, init) => fetch(input, { ...init, cache: "no-store" });

/**
 * Anon client for public reads. Public pages pass nothing and get Next's
 * cached fetch (with the page's revalidate). The dashboard passes
 * { fresh: true } so it never reads a cached list.
 */
export function createAnonClient(options: { fresh?: boolean } = {}): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, options.fresh ? { global: { fetch: noStoreFetch } } : undefined);
}
