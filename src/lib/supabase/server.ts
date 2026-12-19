import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getRuntimeVar } from "@/lib/supabase/admin";

type CookieToSet = {
  name: string;
  value: string;
  options: CookieOptions;
};

export async function createServerSupabase() {
  const url =
    (await getRuntimeVar("SUPABASE_URL")) ??
    (await getRuntimeVar("NEXT_PUBLIC_SUPABASE_URL"));
  const anonKey = await getRuntimeVar("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  if (!url || !anonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component context; middleware handles cookie refresh.
        }
      },
    },
  });
}
