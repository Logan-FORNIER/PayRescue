# PayRescue

Récupération intelligente des paiements Stripe échoués à prix fixe (0 % de commission).

## Démarrage rapide

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000) :
- `/` : Landing page de validation, simulateur ROI interactif et formulaire d'inscription bêta.
- `/dashboard` : Tableau de bord ROI (mode démo intégré, puis connecté à Stripe OAuth).
- `/update-card/demo` : Page 1-clic sans mot de passe pour mettre à jour une carte bancaire.

## Configuration production (Supabase + Stripe)

1. Copier `.env.example` vers `.env.local` et renseigner vos clés.
2. Exécuter `supabase/schema.sql` dans l'éditeur SQL de votre projet Supabase.
3. Configurer un webhook Stripe pointant vers `POST /api/webhooks/stripe` pour les événements :
   - `invoice.payment_failed`
   - `invoice.payment_succeeded`
   - `customer.subscription.deleted`

## Vérification

```bash
npm run typecheck
npm run test
npm run build
```
