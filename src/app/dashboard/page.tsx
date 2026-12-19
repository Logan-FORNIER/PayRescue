import Link from "next/link";
import { ArrowLeft, Link2, LogOut, CheckCircle2, AlertTriangle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RecoveryDashboardClient } from "@/components/RecoveryDashboardClient";
import { OrgSettingsPanel } from "@/components/OrgSettingsPanel";
import { DEMO_RECOVERY_CASES, type RecoveryCaseRecord } from "@/lib/demo-data";
import { formatMoney, normalizeCurrency, sumMoney } from "@/lib/money";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { getOrCreateUserOrganization, type OrganizationRecord } from "@/lib/org";
import type { DeclineCategory } from "@/lib/dunning-engine";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard ROI — PayRescue",
  description: "Suivi temps réel des paiements Stripe récupérés et des relances en cours.",
};

interface DbRecoveryRow {
  id: string;
  stripe_invoice_id: string;
  customer_name: string | null;
  customer_email: string;
  amount_due_cents: number;
  recovered_amount_cents: number;
  currency: string;
  decline_code: string;
  decline_category: DeclineCategory;
  status: "recovering" | "recovered" | "failed" | "canceled";
  is_vip: boolean;
  attempt_count: number;
  created_at: string;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ stripe_connected?: string; stripe_error?: string }>;
}) {
  const params = await searchParams;
  const authSupabase = await createServerSupabase();
  const userRes = authSupabase ? await authSupabase.auth.getUser() : null;
  const user = userRes?.data.user ?? null;

  let org: OrganizationRecord | null = null;
  let connectedStripeAccountId: string | null = null;
  let cases: readonly RecoveryCaseRecord[] = DEMO_RECOVERY_CASES;
  let isLiveTenant = false;

  if (user) {
    org = await getOrCreateUserOrganization({
      userId: user.id,
      email: user.email,
    });

    const admin = await createAdminClient();
    if (org && admin) {
      isLiveTenant = true;

      const [connRes, casesRes] = await Promise.all([
        admin
          .from("stripe_connections")
          .select("stripe_account_id")
          .eq("org_id", org.id)
          .maybeSingle(),
        admin
          .from("recovery_cases")
          .select(
            "id, stripe_invoice_id, customer_name, customer_email, amount_due_cents, recovered_amount_cents, currency, decline_code, decline_category, status, is_vip, attempt_count, created_at"
          )
          .eq("org_id", org.id)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      connectedStripeAccountId = connRes.data?.stripe_account_id
        ? String(connRes.data.stripe_account_id)
        : null;

      cases = ((casesRes.data ?? []) as unknown as DbRecoveryRow[]).map((row) => ({
        id: row.id,
        stripeInvoiceId: row.stripe_invoice_id,
        customerName: row.customer_name ?? row.customer_email,
        customerEmail: row.customer_email,
        amountDueCents: Number(row.amount_due_cents),
        recoveredAmountCents: Number(row.recovered_amount_cents),
        currency: normalizeCurrency(row.currency),
        declineCode: row.decline_code,
        declineCategory: row.decline_category,
        status: row.status,
        isVip: Boolean(row.is_vip),
        emailsSent: Number(row.attempt_count ?? 1),
        nextActionLabel:
          row.status === "recovered"
            ? "Paiement récupéré via Stripe"
            : "Séquence de relance active",
        createdAtIso: row.created_at,
      }));
    }
  }

  const primaryCurrency = normalizeCurrency(org?.default_currency ?? "EUR");
  const recoveredCases = cases.filter(
    (c) => c.status === "recovered" && c.currency === primaryCurrency
  );
  const recoveringCases = cases.filter(
    (c) => c.status === "recovering" && c.currency === primaryCurrency
  );

  const recoveredTotal = sumMoney(
    recoveredCases.map((c) => ({
      amountCents: c.recoveredAmountCents,
      currency: primaryCurrency,
    })),
    primaryCurrency
  );

  const atRiskTotal = sumMoney(
    recoveringCases.map((c) => ({
      amountCents: c.amountDueCents,
      currency: primaryCurrency,
    })),
    primaryCurrency
  );

  const totalProcessedCents = recoveredTotal.amountCents + atRiskTotal.amountCents;
  const recoveryRatePct =
    totalProcessedCents > 0
      ? Math.round((recoveredTotal.amountCents / totalProcessedCents) * 100)
      : 0;

  const planCostCents = 5900;
  const roiMultiplier =
    recoveredTotal.amountCents > 0
      ? Math.round((recoveredTotal.amountCents / planCostCents) * 10) / 10
      : 0;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!user ? (
          <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-cobalt/30 bg-cobalt/5 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-ink">
              <strong>Mode démonstration :</strong> l&apos;accès Stripe Live ouvre par vagues
              bêta privées (-50 % à vie). Réservez votre place pour être activé en priorité.
            </p>
            <div className="flex shrink-0 gap-2.5">
              <Link
                href="/login"
                className="rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink/30"
              >
                Déjà invité ?
              </Link>
              <Link
                href="/#beta"
                className="rounded-lg bg-cobalt px-3.5 py-2 text-xs font-semibold text-white hover:bg-cobalt-hover"
              >
                Rejoindre la bêta
              </Link>
            </div>
          </div>
        ) : null}

        {params.stripe_connected ? (
          <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-ledger/30 bg-emerald-soft px-4 py-3 text-sm text-emerald-ledger">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Compte Stripe connecté (<code className="font-mono">{params.stripe_connected}</code>
              ). Vos factures ouvertes récentes ont été synchronisées.
            </span>
          </div>
        ) : null}

        {params.stripe_error ? (
          <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-alert/30 bg-rose-50 px-4 py-3 text-sm text-rose-alert">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Connexion Stripe interrompue :{" "}
              <code className="font-mono">{params.stripe_error.slice(0, 80)}</code>
            </span>
          </div>
        ) : null}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retour à l&apos;accueil</span>
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {org ? org.name : "Tableau de bord ROI"}
              </h1>
              <span
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium ${
                  connectedStripeAccountId
                    ? "bg-emerald-soft text-emerald-ledger"
                    : "border border-line bg-surface text-ink-muted"
                }`}
              >
                {connectedStripeAccountId
                  ? `Stripe connecté (${connectedStripeAccountId})`
                  : isLiveTenant
                    ? "Stripe non connecté"
                    : "Mode démonstration"}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              {user ? `Connecté en tant que ${user.email}` : "Données simulées de démonstration"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {user ? (
              <a
                href="/api/stripe/connect"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-cobalt px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover"
              >
                <Link2 className="h-4 w-4" />
                <span>
                  {connectedStripeAccountId ? "Reconnecter Stripe" : "Connecter Stripe OAuth"}
                </span>
              </a>
            ) : (
              <Link
                href="/#beta"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-cobalt px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover"
              >
                <Link2 className="h-4 w-4" />
                <span>Demander un accès bêta Stripe</span>
              </Link>
            )}

            {user ? (
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink-muted hover:text-ink"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Déconnexion</span>
                </button>
              </form>
            ) : null}
          </div>
        </div>

        {/* 4 KPI financiers clés */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Récupéré ce mois-ci</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-emerald-ledger">
              +{formatMoney(recoveredTotal.amountCents, primaryCurrency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {recoveredCases.length} facture{recoveredCases.length > 1 ? "s" : ""} sauvée
              {recoveredCases.length > 1 ? "s" : ""}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Taux de récupération</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
              {recoveryRatePct} %
            </p>
            <p className="mt-1 text-xs text-ink-muted">Sur volume traité (30j)</p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Montant en relance</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-amber-alert">
              {formatMoney(atRiskTotal.amountCents, primaryCurrency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {recoveringCases.length} facture{recoveringCases.length > 1 ? "s" : ""} active
              {recoveringCases.length > 1 ? "s" : ""}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Multiplicateur ROI</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-cobalt">
              {roiMultiplier}x
            </p>
            <p className="mt-1 text-xs text-ink-muted">vs forfait 59 €/mois</p>
          </div>
        </div>

        {isLiveTenant && cases.length === 0 ? (
          <section className="mt-8 rounded-xl border border-line bg-surface p-8 text-center">
            <h2 className="text-base font-semibold text-ink">
              {connectedStripeAccountId
                ? "Aucun paiement échoué détecté pour le moment"
                : "Connectez votre compte Stripe pour activer la récupération"}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-ink-muted">
              {connectedStripeAccountId
                ? "Dès qu'un prélèvement Stripe échoue, PayRescue classe automatiquement le motif de refus et déclenche la séquence de relance."
                : "Cliquez sur « Connecter Stripe OAuth » en haut à droite. En mode test Stripe, vous pouvez déclencher un paiement refusé pour voir la relance en direct."}
            </p>
          </section>
        ) : (
          <RecoveryDashboardClient cases={cases} />
        )}

        {org ? (
          <OrgSettingsPanel
            initialName={org.name}
            initialVipThresholdEuros={Math.round(org.vip_threshold_cents / 100)}
            initialVipWebhookUrl={org.vip_webhook_url ?? ""}
          />
        ) : null}
      </main>
    </div>
  );
}
