import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Conditions Générales de Vente (CGV) — PayRescue",
  description: "Conditions Générales de Vente applicables aux abonnements SaaS PayRescue.",
};

export default function CgvPage() {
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
          Conditions Générales de Vente (CGV)
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Applicables aux professionnels (B2B) — Dernière mise à jour : décembre 2026.
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-ink-muted">
          <section>
            <h2 className="text-base font-semibold text-ink">1. Objet et clientèle</h2>
            <p className="mt-2">
              PayRescue fournit un logiciel SaaS B2B d&apos;automatisation de relance des
              paiements Stripe échoués (Smart Dunning). Les services sont exclusivement
              destinés aux professionnels, sociétés et indépendants.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              2. Tarifs fixes et absence de commission
            </h2>
            <p className="mt-2">
              Les abonnements sont facturés à prix fixe mensuel selon le palier choisi
              (Starter 29 €/mois, Growth 59 €/mois, Scale 119 €/mois), sans aucune commission
              sur les revenus récupérés. TVA non applicable, art. 293 B du CGI (le cas échéant
              selon statut fiscal).
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              3. Essai, renouvellement et résiliation
            </h2>
            <p className="mt-2">
              L&apos;abonnement est sans engagement de durée. Le client peut résilier en un
              clic à tout moment avant la date anniversaire mensuelle ; l&apos;accès reste
              actif jusqu&apos;à la fin de la période déjà réglée.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">4. Responsabilité</h2>
            <p className="mt-2">
              PayRescue agit en tant que prestataire technique soumis à une obligation de
              moyens. Les paiements sont traités exclusivement par Stripe ; PayRescue ne
              garantit pas un taux fixe de recouvrement et ne saurait être tenu responsable
              des décisions de refus des banques émettrices.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
