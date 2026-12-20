import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Politique de Confidentialité (RGPD) — PayRescue",
  description:
    "Protection des données personnelles, bases légales, durées de conservation, transferts UE/USA et droits RGPD chez PayRescue.",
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
          Conforme aux Articles 13 et 44 du Règlement (UE) 2016/679 (RGPD) — Base de données
          hébergée en Union Européenne (Francfort,{" "}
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
            <h2 className="text-base font-semibold text-ink">
              2. Finalités, bases légales et durées de conservation
            </h2>
            <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-surface">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line bg-canvas text-ink">
                    <th className="px-3.5 py-2.5 font-semibold">Traitement</th>
                    <th className="px-3.5 py-2.5 font-semibold">Base légale (RGPD)</th>
                    <th className="px-3.5 py-2.5 font-semibold">Durée de conservation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="px-3.5 py-2.5 font-medium text-ink">
                      Liste d&apos;attente bêta
                    </td>
                    <td className="px-3.5 py-2.5">Consentement (Art. 6.1.a)</td>
                    <td className="px-3.5 py-2.5">3 ans max. après dernier contact</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-medium text-ink">
                      Compte client & relances Stripe
                    </td>
                    <td className="px-3.5 py-2.5">Exécution du contrat (Art. 6.1.b)</td>
                    <td className="px-3.5 py-2.5">Durée du contrat + 30 jours</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-medium text-ink">
                      Facturation & comptabilité
                    </td>
                    <td className="px-3.5 py-2.5">Obligation légale (Art. 6.1.c)</td>
                    <td className="px-3.5 py-2.5">10 ans (Code de commerce)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              3. Sous-traitants & Transferts hors Union Européenne (Art. 44 RGPD)
            </h2>
            <p className="mt-2">
              La base de données principale (Supabase) est hébergée en Allemagne (UE).
              Certains prestataires techniques (Cloudflare, Stripe, Resend) sont établis aux
              États-Unis ; ces transferts sont encadrés par le cadre{" "}
              <strong className="text-ink">EU-US Data Privacy Framework (DPF)</strong> et/ou
              les <strong className="text-ink">Clauses Contractuelles Types (CCT)</strong> de
              la Commission européenne. Consultez la liste complète dans notre{" "}
              <Link href="/legal/dpa" className="text-cobalt hover:underline">
                Accord de Sous-Traitance (DPA)
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              4. Cookies et stockage local (exemption CNIL)
            </h2>
            <p className="mt-2">
              PayRescue n&apos;utilise{" "}
              <strong className="text-ink">
                aucun cookie publicitaire ni outil de suivi tiers
              </strong>
              . Seuls des traceurs strictement nécessaires au fonctionnement du service sont
              utilisés (cookie de session Supabase Auth et préférence d&apos;affichage
              clair/sombre dans <code className="font-mono text-xs">localStorage</code>),
              dispensés de consentement préalable.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-ink">
              5. Vos droits RGPD & Réclamation CNIL
            </h2>
            <p className="mt-2">
              Vous disposez d&apos;un droit d&apos;accès, de rectification, de portabilité
              (disponible en un clic depuis votre espace client), d&apos;opposition et
              d&apos;effacement de vos données. Pour exercer ces droits, écrivez à{" "}
              <a href="mailto:logan.fornier@orange.fr" className="text-cobalt hover:underline">
                logan.fornier@orange.fr
              </a>{" "}
              (réponse sous 72 h ouvrées). Si vous estimez que vos droits ne sont pas
              respectés, vous pouvez introduire une réclamation auprès de la{" "}
              <strong className="text-ink">CNIL</strong> (www.cnil.fr).
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
