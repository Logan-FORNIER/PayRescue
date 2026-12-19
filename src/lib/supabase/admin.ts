import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function getSupabaseUrl(): string | undefined {
  // Read dynamically so Next.js build-time inlining does not replace
  // Cloudflare Workers runtime vars with undefined.
  const runtimeKey = "NEXT_PUBLIC_SUPABASE_URL";
  return process.env.SUPABASE_URL ?? process.env[runtimeKey];
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function createAdminClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
