import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Conditions Générales de Vente (CGV) — PayRescue",
  description:
    "Conditions Générales de Vente B2B applicables aux abonnements SaaS PayRescue (Articles L441-1, L441-10 et D441-5 du Code de commerce).",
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
          Applicables exclusivement aux professionnels (B2B) — Dernière mise à jour :
          décembre 2026.
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-ink-muted">
          <section>
            <h2 className="text-base font-semibold text-ink">1. Objet et clientèle B2B</h2>
            <p className="mt-2">
              PayRescue édite un logiciel SaaS B2B d&apos;automatisation de relance des
              paiements Stripe échoués (Smart Dunning). Les présentes CGV s&apos;appliquent
              exclusivement aux clients professionnels agissant dans le cadre de leur activité
              commerciale, artisanale, libérale ou associative. PayRescue agit en tant que
              prestataire technique pur et n&apos;encaisse ni ne détient jamais les fonds
              transitant sur le compte Stripe du Client.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              2. Tarifs fixes, facturation et TVA
            </h2>
            <p className="mt-2">
              Les abonnements sont facturés à prix fixe mensuel selon le palier choisi
              (Starter 29 €/mois, Growth 59 €/mois, Scale 119 €/mois), sans aucune commission
              sur les revenus récupérés. TVA non applicable, art. 293 B du CGI (en cas de
              franchise en base applicable).
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              3. Conditions de règlement et retards de paiement (Art. L441-10 & D441-5 C. com.)
            </h2>
            <p className="mt-2">
              Les abonnements sont payables d&apos;avance par prélèvement carte bancaire via
              Stripe à chaque date anniversaire mensuelle. Conformément aux articles L441-10
              et D441-5 du Code de commerce, tout retard de paiement entraîne de plein droit,
              sans mise en demeure préalable, l&apos;application de pénalités de retard au taux
              de refinancement de la BCE majoré de 10 points de pourcentage (avec un minimum
              de 3 fois le taux d&apos;intérêt légal) ainsi qu&apos;une{" "}
              <strong className="text-ink">
                indemnité forfaitaire pour frais de recouvrement de 40 €
              </strong>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              4. Résiliation & Protection des données (DPA)
            </h2>
            <p className="mt-2">
              Les abonnements sont sans engagement de durée et résiliables à tout moment en un
              clic depuis le portail de facturation Stripe dans l&apos;espace client. Le
              traitement des données personnelles des clients finaux est régi par l&apos;
              <Link href="/legal/dpa" className="text-cobalt hover:underline">
                Accord de Sous-Traitance RGPD (DPA)
              </Link>
              , qui fait partie intégrante des présentes CGV.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              5. Responsabilité & Droit applicable
            </h2>
            <p className="mt-2">
              PayRescue est tenu à une obligation de moyens. La responsabilité totale de
              PayRescue, toutes causes confondues, est plafonnée au montant des sommes
              effectivement versées par le Client au cours des 3 derniers mois. Les présentes
              CGV sont soumises au droit français ; à défaut de résolution amiable, tout litige
              relève de la compétence exclusive des tribunaux français compétents du ressort
              du siège de l&apos;éditeur.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
