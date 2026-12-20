import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Accord de Sous-Traitance RGPD (DPA) — PayRescue",
  description:
    "Annexe de sous-traitance des données personnelles (Article 28 du RGPD) applicable aux clients B2B de PayRescue.",
};

const SUBPROCESSORS = [
  {
    name: "Supabase Inc.",
    role: "Hébergement base de données PostgreSQL & authentification",
    location: "Union Européenne (Francfort, eu-central-1)",
    safeguard: "Hébergement UE + Clauses Contractuelles Types (CCT)",
  },
  {
    name: "Cloudflare, Inc.",
    role: "Hébergement applicatif Edge (Workers) & protection DDoS",
    location: "Réseau mondial / États-Unis",
    safeguard: "EU-US Data Privacy Framework (DPF) + CCT",
  },
  {
    name: "Stripe, Inc. / Stripe Payments Europe Ltd",
    role: "Traitement des paiements, Connect OAuth & Stripe Elements",
    location: "Irlande (UE) / États-Unis",
    safeguard: "Entité UE + EU-US DPF + CCT + PCI-DSS Niveau 1",
  },
  {
    name: "Resend Inc.",
    role: "Routage et envoi des emails transactionnels de relance",
    location: "États-Unis",
    safeguard: "Clauses Contractuelles Types (CCT)",
  },
] as const;

export default function DpaPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Retour à l&apos;accueil</span>
        </Link>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink">
          Accord de Sous-Traitance RGPD (DPA)
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Annexe conforme à l&apos;Article 28 du Règlement (UE) 2016/679 (RGPD) — Partie
          intégrante des{" "}
          <Link href="/legal/cgv" className="text-cobalt hover:underline">
            Conditions Générales de Vente
          </Link>
          .
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-ink-muted">
          <section>
            <h2 className="text-base font-semibold text-ink">1. Rôles des parties</h2>
            <p className="mt-2">
              Dans le cadre de l&apos;utilisation de PayRescue, le Client professionnel agit
              en qualité de <strong className="text-ink">Responsable de traitement</strong>{" "}
              des données de ses propres utilisateurs finaux. PayRescue agit exclusivement en
              qualité de <strong className="text-ink">Sous-traitant</strong> sur instructions
              documentées du Client (activation des webhooks Stripe et des séquences de
              relance).
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              2. Nature, finalité et catégories de données
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Finalité :</strong> automatisation des
                notifications en cas d&apos;échec de prélèvement Stripe et mise à disposition
                d&apos;un lien sécurisé Stripe Elements pour mettre à jour la carte.
              </li>
              <li>
                <strong className="text-ink">Catégories de données :</strong> nom/prénom du
                client final (si présent sur Stripe), adresse email, identifiant facture et
                client Stripe, montant, devise et code de refus Stripe.
              </li>
              <li>
                <strong className="text-ink">Exclusion stricte :</strong> aucune donnée de
                carte bancaire (PAN, CVC, date d&apos;expiration) ne transite ni n&apos;est
                stockée sur les serveurs de PayRescue.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              3. Mesures techniques et organisationnelles (Art. 32 RGPD)
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Chiffrement en transit (HTTPS / TLS 1.3 + HSTS).</li>
              <li>
                Chiffrement applicatif <code className="font-mono text-xs">AES-256-GCM</code>{" "}
                des jetons OAuth Stripe Connect avant persistance en base.
              </li>
              <li>
                Isolation multi-tenant par Row Level Security (RLS) sur PostgreSQL et jetons
                HMAC-SHA256 à durée limitée pour les liens 1-clic.
              </li>
              <li>
                Vérification cryptographique des signatures de webhooks Stripe et idempotence.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              4. Sous-traitants ultérieurs autorisés (Art. 28.2 RGPD)
            </h2>
            <p className="mt-2">
              Le Client accorde une autorisation générale à PayRescue pour recourir aux
              sous-traitants ultérieurs suivants. PayRescue informera le Client au moins 15
              jours avant tout ajout ou remplacement afin de lui permettre d&apos;exercer son
              droit d&apos;opposition.
            </p>
            <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line bg-canvas text-ink">
                    <th className="px-3.5 py-2.5 font-semibold">Sous-traitant</th>
                    <th className="px-3.5 py-2.5 font-semibold">Rôle</th>
                    <th className="px-3.5 py-2.5 font-semibold">Localisation & Garanties</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {SUBPROCESSORS.map((sub) => (
                    <tr key={sub.name}>
                      <td className="px-3.5 py-2.5 font-medium text-ink">{sub.name}</td>
                      <td className="px-3.5 py-2.5">{sub.role}</td>
                      <td className="px-3.5 py-2.5">
                        {sub.location} — {sub.safeguard}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              5. Violation de données & Sort des données en fin de contrat
            </h2>
            <p className="mt-2">
              PayRescue notifie le Client par email dans un délai maximum de{" "}
              <strong className="text-ink">48 heures</strong> après avoir pris connaissance
              d&apos;une violation de données personnelles. À la résiliation du compte, le
              Client peut exporter ses données en un clic depuis son tableau de bord ; les
              données opérationnelles sont supprimées sous{" "}
              <strong className="text-ink">30 jours</strong> maximum.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
