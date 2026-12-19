"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

interface AuthFormProps {
  mode: "login" | "signup";
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; message: string }
  | { status: "confirm_email"; message: string };

export function AuthForm({
  mode,
  supabaseUrl,
  supabaseAnonKey,
}: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<FormState>({ status: "idle" });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.status === "submitting") return;

    setState({ status: "submitting" });
    try {
      const supabase = createBrowserSupabase({
        url: supabaseUrl,
        anonKey: supabaseAnonKey,
      });

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          setState({ status: "error", message: error.message });
          return;
        }
        if (!data.session) {
          setState({
            status: "confirm_email",
            message:
              "Compte créé ! Vérifiez votre boîte email pour confirmer votre adresse puis connectez-vous.",
          });
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setState({
            status: "error",
            message: "Email ou mot de passe incorrect.",
          });
          return;
        }
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setState({
        status: "error",
        message:
          err instanceof Error ? err.message : "Erreur lors de l'authentification.",
      });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="auth-email" className="block text-xs font-medium text-ink">
          Email professionnel
        </label>
        <input
          id="auth-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="fondateur@mon-saas.fr"
          className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="auth-password" className="block text-xs font-medium text-ink">
          Mot de passe
        </label>
        <input
          id="auth-password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="8 caractères minimum"
          className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:outline-none"
        />
      </div>

      {state.status === "error" ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-alert/30 bg-rose-50 p-3 text-xs text-rose-alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.status === "confirm_email" ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-ledger/30 bg-emerald-soft p-3 text-xs text-emerald-ledger"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={state.status === "submitting"}
        className="w-full rounded-lg bg-cobalt px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover disabled:opacity-60"
      >
        {state.status === "submitting"
          ? "Chargement..."
          : mode === "signup"
            ? "Créer mon compte bêta"
            : "Se connecter"}
      </button>

      <p className="text-center text-xs text-ink-muted">
        {mode === "signup" ? (
          <>
            Déjà inscrit ?{" "}
            <Link href="/login" className="font-semibold text-cobalt hover:underline">
              Se connecter
            </Link>
          </>
        ) : (
          <>
            Pas encore de compte ?{" "}
            <Link href="/signup" className="font-semibold text-cobalt hover:underline">
              Créer un compte
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
