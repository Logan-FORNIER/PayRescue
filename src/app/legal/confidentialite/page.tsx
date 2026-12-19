import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Politique de Confidentialité (RGPD) — PayRescue",
  description: "Protection des données personnelles et sécurité Stripe chez PayRescue.",
};

export default function ConfidentialitePage() {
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
          Politique de Confidentialité (RGPD)
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Hébergement des données en Union Européenne (Francfort,{" "}
          <code className="font-mono text-xs">eu-central-1</code>).
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-ink-muted">
          <section>
            <h2 className="text-base font-semibold text-ink">
              1. Données bancaires : zéro stockage
            </h2>
            <p className="mt-2">
              PayRescue <strong className="text-ink">ne collecte ni ne stocke jamais</strong>{" "}
              les numéros de carte bancaire ou codes CVC. La saisie des moyens de paiement
              s&apos;effectue exclusivement dans les champs sécurisés Stripe Elements
              (certifiés PCI-DSS niveau 1).
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">2. Données traitées</h2>
            <p className="mt-2">
              Nous traitons uniquement les données strictement nécessaires au service :
              adresse email professionnelle, métadonnées de factures Stripe (identifiant,
              montant, devise, motif de refus) et jetons OAuth chiffrés en AES-256-GCM.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">3. Vos droits RGPD</h2>
            <p className="mt-2">
              Vous disposez d&apos;un droit d&apos;accès, de rectification, de portabilité et
              de suppression de vos données. Pour exercer ces droits, écrivez à{" "}
              <a href="mailto:contact@payrescue.io" className="text-cobalt hover:underline">
                contact@payrescue.io
              </a>{" "}
              (réponse garantie sous 72 h ouvrées).
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
