import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type EnvMap = Record<string, unknown>;

async function readRuntimeEnv(): Promise<EnvMap> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    if (ctx && typeof ctx.env === "object" && ctx.env !== null) {
      return ctx.env as EnvMap;
    }
  } catch {
    // Running outside Cloudflare Workers (local next dev / Vitest)
  }
  return {};
}

function pickString(cfEnv: EnvMap, key: string): string | undefined {
  const fromCf = cfEnv[key];
  if (typeof fromCf === "string" && fromCf.trim().length > 0) {
    return fromCf.trim();
  }
  const fromProcess = process.env[key];
  if (typeof fromProcess === "string" && fromProcess.trim().length > 0) {
    return fromProcess.trim();
  }
  return undefined;
}

export async function getRuntimeVar(key: string): Promise<string | undefined> {
  const cfEnv = await readRuntimeEnv();
  return pickString(cfEnv, key);
}

export async function getSupabaseAdminConfig(): Promise<{
  url: string | undefined;
  serviceKey: string | undefined;
}> {
  const cfEnv = await readRuntimeEnv();
  const url =
    pickString(cfEnv, "SUPABASE_URL") ??
    pickString(cfEnv, "NEXT_PUBLIC_SUPABASE_URL");
  const serviceKey = pickString(cfEnv, "SUPABASE_SERVICE_ROLE_KEY");
  return { url, serviceKey };
}

export async function createAdminClient(): Promise<SupabaseClient | null> {
  const { url, serviceKey } = await getSupabaseAdminConfig();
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
