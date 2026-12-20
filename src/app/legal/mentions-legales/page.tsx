import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Mentions Légales — PayRescue",
  description: "Mentions légales obligatoires de la plateforme SaaS PayRescue.",
};

export default function MentionsLegalesPage() {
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
          Mentions Légales
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Conformément à la loi n° 2004-575 du 21 juin 2004 pour la confiance dans
          l&apos;économie numérique (LCEN).
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-ink-muted">
          <section>
            <h2 className="text-base font-semibold text-ink">1. Éditeur du site</h2>
            <p className="mt-2">
              Le service <strong className="text-ink">PayRescue</strong> est actuellement
              exploité en phase de{" "}
              <strong className="text-ink">bêta privée non commerciale</strong> (aucune
              facturation n&apos;est effectuée à ce stade). Il est édité à titre personnel
              par <strong className="text-ink">Logan Fornier</strong> (France). Les
              identifiants d&apos;entreprise (numéro SIRET et adresse professionnelle) seront
              publiés sur cette page préalablement à l&apos;ouverture de la facturation
              commerciale.
            </p>
            <p className="mt-2">
              Contact :{" "}
              <a href="mailto:logan.fornier@orange.fr" className="text-cobalt hover:underline">
                logan.fornier@orange.fr
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">2. Hébergement</h2>
            <p className="mt-2">
              Application web hébergée sur <strong className="text-ink">Cloudflare, Inc.</strong>{" "}
              (101 Townsend St, San Francisco, CA 94107, USA) et base de données hébergée en
              Union Européenne (<code className="font-mono text-xs">eu-central-1</code>,
              Francfort) via <strong className="text-ink">Supabase</strong>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">3. Propriété intellectuelle</h2>
            <p className="mt-2">
              L&apos;ensemble des contenus, marques, interfaces et codes sources de PayRescue
              sont la propriété exclusive de l&apos;éditeur. PayRescue est un service
              indépendant et n&apos;est pas affilié à Stripe, Inc.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
