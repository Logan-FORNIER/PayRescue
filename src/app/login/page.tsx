import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AuthForm } from "@/components/AuthForm";
import { getRuntimeVar } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Connexion — PayRescue",
};

export default async function LoginPage() {
  const [supabaseUrl, supabaseAnonKey] = await Promise.all([
    getRuntimeVar("SUPABASE_URL").then(
      (v) => v ?? getRuntimeVar("NEXT_PUBLIC_SUPABASE_URL")
    ),
    getRuntimeVar("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  ]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-7 shadow-xs">
        <Link href="/" className="inline-flex items-center gap-2 text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cobalt text-white">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="text-base font-semibold">PayRescue</span>
        </Link>

        <h1 className="mt-5 text-xl font-semibold text-ink">Connexion</h1>
        <p className="mt-1 text-xs text-ink-muted">
          Accédez à votre tableau de bord Stripe et à vos séquences de relance.
        </p>

        <div className="mt-6">
          <AuthForm
            mode="login"
            supabaseUrl={supabaseUrl}
            supabaseAnonKey={supabaseAnonKey}
          />
        </div>
      </div>
    </main>
  );
}
