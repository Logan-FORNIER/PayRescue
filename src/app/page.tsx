import Link from "next/link";
import { Check, Lock, Zap, BellRing, CreditCard } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RoiCalculator } from "@/components/RoiCalculator";
import { WaitlistForm } from "@/components/WaitlistForm";

const DECLINE_STRATEGIES = [
  {
    code: "insufficient_funds",
    share: "~44 % des refus",
    title: "Fonds insuffisants",
    nativeProblem: "Stripe relance à intervalles rigides, souvent avant que le compte soit réapprovisionné.",
    payrescueAction:
      "Email doux sans couper l'accès + tentative Stripe automatiquement calée sur la prochaine date de paie (1er, 5, 15 ou 28).",
  },
  {
    code: "expired_card",
    share: "~28 % des refus",
    title: "Carte expirée ou remplacée",
    nativeProblem: "Le client doit retrouver son mot de passe et naviguer dans ses paramètres de facturation.",
    payrescueAction:
      "Envoi sous 1 heure d'un lien sécurisé 1-clic sans mot de passe (Stripe Elements mobile) pour enregistrer la nouvelle carte.",
  },
  {
    code: "do_not_honor",
    share: "~28 % des refus",
    title: "Refus bancaire / plafond",
    nativeProblem: "Un email générique « paiement échoué » laisse le client dans le flou et crée du churn involontaire.",
    payrescueAction:
      "Explication claire du blocage banque + lien vers une autre carte + alerte Slack/Discord immédiate si compte VIP.",
  },
] as const;

const PLANS = [
  {
    name: "Starter",
    price: "29 €",
    cadence: "/ mois",
    limit: "Jusqu'à 10 000 € de MRR",
    featured: false,
    features: [
      "0 % de commission sur revenus récupérés",
      "Segmentation par motif de refus Stripe",
      "Page de mise à jour carte 1-clic sans login",
      "Séquences d'emails illimitées",
    ],
  },
  {
    name: "Growth",
    price: "59 €",
    cadence: "/ mois",
    limit: "Jusqu'à 50 000 € de MRR",
    featured: true,
    features: [
      "Tout ce qui est dans Starter",
      "Domaine d'envoi email personnalisé (SPF/DKIM)",
      "Traduction & adaptation IA selon la langue client",
      "Alertes VIP temps réel (Slack / Discord / Email)",
    ],
  },
  {
    name: "Scale",
    price: "119 €",
    cadence: "/ mois",
    limit: "MRR illimité",
    featured: false,
    features: [
      "Tout ce qui est dans Growth",
      "Multi-comptes Stripe Connect",
      "Export comptable & audit complet des relances",
      "Support fondateur prioritaire (< 4h)",
    ],
  },
] as const;

const FAQ_ITEMS = [
  {
    question: "PayRescue stocke-t-il les numéros de carte bancaire ?",
    answer:
      "Non, jamais. Toutes les saisies de cartes bancaires passent exclusivement par Stripe Elements (certifié PCI-DSS niveau 1). PayRescue ne reçoit ni ne stocke aucun numéro de carte ou CVC.",
  },
  {
    question: "PayRescue prélève-t-il une commission sur les revenus récupérés ?",
    answer:
      "Non. Les tarifs sont strictement fixes (29 €, 59 € ou 119 €/mois selon votre tranche de MRR), avec 0 % de commission sur les paiements récupérés.",
  },
  {
    question: "Quelles devises et plateformes de paiement sont supportées ?",
    answer:
      "PayRescue fonctionne nativement avec les comptes Stripe en EUR (€), USD ($) et GBP (£), avec conversion en direct au taux de la Banque Centrale Européenne dans le simulateur.",
  },
  {
    question: "Où sont hébergées les données et PayRescue est-il conforme au RGPD ?",
    answer:
      "La base de données PostgreSQL est hébergée en Union Européenne (Francfort, eu-central-1), les tokens OAuth Stripe sont chiffrés en AES-256-GCM, un DPA Article 28 est fourni et l'export RGPD se fait en 1 clic.",
  },
] as const;

const JSON_LD_FAQ = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_FAQ) }}
      />
      <Navbar />

      <main>
        {/* Hero asymétrique : promesse claire + calculateur ROI interactif */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 lg:pt-4">
              <h1 className="text-3xl font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-5xl">
                Récupérez vos paiements Stripe échoués sans payer de commission.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
                Les relances natives de Stripe traitent une carte expirée comme un solde
                insuffisant. PayRescue adapte automatiquement le timing, le message et offre
                une page de mise à jour carte en 1 clic sans mot de passe — à prix fixe.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#beta"
                  className="inline-flex items-center rounded-lg bg-cobalt px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover"
                >
                  Démarrer gratuitement (bêta -50 %)
                </a>
                <Link
                  href="/demo"
                  className="inline-flex items-center rounded-lg border border-line bg-surface px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-ink/30"
                >
                  Explorer le dashboard démo
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-6 text-sm">
                <div>
                  <p className="font-mono text-lg font-semibold tabular-nums text-ink">0 %</p>
                  <p className="mt-0.5 text-xs text-ink-muted">de commission prélevée</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold tabular-nums text-ink">2 min</p>
                  <p className="mt-0.5 text-xs text-ink-muted">connexion Stripe OAuth</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold tabular-nums text-ink">
                    1 clic
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">carte à jour sans login</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <RoiCalculator />
            </div>
          </div>
        </section>

        {/* Stratégie par motif de refus Stripe (Ledger structuré) */}
        <section id="strategie" className="border-t border-line bg-surface py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Chaque refus Stripe demande une réponse différente
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                PayRescue lit le <code className="font-mono text-sm text-ink">decline_code</code>{" "}
                renvoyé par Stripe en temps réel et déclenche la séquence la plus efficace pour
                ce cas précis.
              </p>
            </div>

            <div className="mt-10 divide-y divide-line rounded-xl border border-line bg-canvas">
              {DECLINE_STRATEGIES.map((row) => (
                <div
                  key={row.code}
                  className="grid gap-6 p-6 md:grid-cols-12 md:items-start"
                >
                  <div className="md:col-span-3">
                    <span className="inline-block rounded bg-surface px-2.5 py-1 font-mono text-xs font-medium text-ink border border-line">
                      {row.code}
                    </span>
                    <p className="mt-2 text-sm font-semibold text-ink">{row.title}</p>
                    <p className="mt-0.5 font-mono text-xs text-ink-muted">{row.share}</p>
                  </div>

                  <div className="md:col-span-4">
                    <p className="text-xs font-medium text-ink-muted">
                      Limite de Stripe par défaut
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                      {row.nativeProblem}
                    </p>
                  </div>

                  <div className="md:col-span-5">
                    <p className="text-xs font-medium text-emerald-ledger">
                      Action automatique PayRescue
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink">
                      {row.payrescueAction}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* 3 preuves techniques concrètes */}
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-line bg-surface p-6">
                <CreditCard className="h-5 w-5 text-cobalt" strokeWidth={1.75} />
                <h3 className="mt-4 text-base font-semibold text-ink">
                  Page carte 1-clic brandée
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Lien signé et temporaire sur Stripe Elements. Votre client met à jour sa
                  carte sur mobile en 15 secondes sans jamais taper de mot de passe.
                </p>
                <Link
                  href="/update-card/demo"
                  className="mt-4 inline-block text-sm font-semibold text-cobalt hover:underline"
                >
                  Tester la page client
                </Link>
              </div>

              <div className="rounded-xl border border-line bg-surface p-6">
                <BellRing className="h-5 w-5 text-cobalt" strokeWidth={1.75} />
                <h3 className="mt-4 text-base font-semibold text-ink">
                  Alertes comptes VIP
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Définissez un seuil (ex: 100 €/mois). Dès qu&apos;un gros client échoue,
                  vous recevez une alerte immédiate sur Slack ou Discord pour intervenir.
                </p>
              </div>

              <div className="rounded-xl border border-line bg-surface p-6">
                <Lock className="h-5 w-5 text-cobalt" strokeWidth={1.75} />
                <h3 className="mt-4 text-base font-semibold text-ink">
                  Zéro donnée bancaire stockée
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Toutes les cartes transitent exclusivement par Stripe Elements. PayRescue
                  traite uniquement les métadonnées de facturation et les webhooks idempotents.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Tarifs fixes transparents */}
        <section id="tarifs" className="border-t border-line py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Prix fixe. Zéro taxe sur votre croissance.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                Contrairement aux outils qui prélèvent un pourcentage sur vos paiements
                récupérés, votre facture reste prévisible. Gratuit jusqu&apos;au 1er paiement
                sauvé.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {PLANS.map((plan) => (
                <article
                  key={plan.name}
                  className={`flex flex-col justify-between rounded-xl border p-6 ${
                    plan.featured
                      ? "border-cobalt bg-surface ring-1 ring-cobalt/20"
                      : "border-line bg-surface"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-ink">{plan.name}</h3>
                      {plan.featured ? (
                        <span className="rounded-md bg-cobalt/10 px-2.5 py-0.5 text-xs font-semibold text-cobalt">
                          Populaire
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{plan.limit}</p>

                    <div className="mt-5 flex items-baseline gap-1 border-y border-line py-4">
                      <span className="font-mono text-3xl font-semibold tabular-nums text-ink">
                        {plan.price}
                      </span>
                      <span className="text-sm text-ink-muted">{plan.cadence}</span>
                    </div>

                    <ul className="mt-5 space-y-2.5 text-sm text-ink-muted">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-ledger" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href="#beta"
                    className={`mt-7 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                      plan.featured
                        ? "bg-cobalt text-white hover:bg-cobalt-hover"
                        : "border border-line bg-canvas text-ink hover:border-ink/30"
                    }`}
                  >
                    Essayer gratuitement
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Factuelle (SEO / GEO) */}
        <section id="faq" className="border-t border-line py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Questions fréquentes (Sécurité, Tarifs & RGPD)
            </h2>
            <dl className="mt-8 divide-y divide-line rounded-xl border border-line bg-surface">
              {FAQ_ITEMS.map((item) => (
                <div key={item.question} className="p-6">
                  <dt className="text-sm font-semibold text-ink">{item.question}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {item.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Section Bêta / Validation */}
        <section id="beta" className="border-t border-line bg-surface py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="grid gap-10 rounded-xl border border-line bg-canvas p-6 sm:p-10 md:grid-cols-12">
              <div className="md:col-span-5">
                <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-soft px-2.5 py-1 text-xs font-semibold text-emerald-ledger">
                  <Zap className="h-3.5 w-3.5" />
                  <span>Accès Bêta Fondateurs</span>
                </div>
                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
                  Connectez Stripe en 2 minutes
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  Les 25 premiers SaaS et boutiques bénéficient de{" "}
                  <strong className="text-ink">-50 % à vie</strong> sur tous les paliers et
                  d&apos;un onboarding direct avec le fondateur.
                </p>
              </div>

              <div className="md:col-span-7">
                <WaitlistForm />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-canvas py-10 text-xs text-ink-muted">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <p>© {new Date().getFullYear()} PayRescue. Non affilié à Stripe, Inc.</p>
          <div className="flex flex-wrap gap-5">
            <Link href="/alternatives/churnkey" className="hover:text-ink">
              Alternative Churnkey
            </Link>
            <Link href="/guides/stripe-insufficient-funds" className="hover:text-ink">
              Guide insufficient_funds
            </Link>
            <Link href="/demo" className="hover:text-ink">
              Démo Dashboard
            </Link>
            <Link href="/update-card/demo" className="hover:text-ink">
              Démo Page 1-Clic
            </Link>
            <Link href="/legal/mentions-legales" className="hover:text-ink">
              Mentions Légales
            </Link>
            <Link href="/legal/cgv" className="hover:text-ink">
              CGV
            </Link>
            <Link href="/legal/confidentialite" className="hover:text-ink">
              Confidentialité (RGPD)
            </Link>
            <Link href="/legal/dpa" className="hover:text-ink">
              Sous-traitance (DPA)
            </Link>
            <a href="mailto:logan.fornier@orange.fr" className="hover:text-ink">
              logan.fornier@orange.fr
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
