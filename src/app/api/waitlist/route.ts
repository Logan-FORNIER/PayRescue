import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const WaitlistSchema = z.object({
  email: z.string().trim().email("Veuillez entrer une adresse email professionnelle valide."),
  companyName: z.string().trim().max(120).optional(),
  mrrBand: z.enum(["under_5k", "5k_20k", "20k_100k", "over_100k"]),
});

export async function POST(request: Request) {
  const rl = checkRateLimit({
    key: `waitlist:${getClientIp(request)}`,
    limit: 5,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = WaitlistSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Données invalides.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const supabase = await createAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: true,
        mode: "preview",
        message:
          "Inscription enregistrée (mode prévisualisation locale). Ajoutez vos clés Supabase dans .env.local pour persister en base.",
      },
      { status: 201 }
    );
  }

  const { error } = await supabase.from("waitlist_leads").upsert(
    {
      email: parsed.data.email.toLowerCase(),
      company_name: parsed.data.companyName || null,
      mrr_band: parsed.data.mrrBand,
      stripe_used: true,
      source: "landing_page",
    },
    { onConflict: "email" }
  );

  if (error) {
    return NextResponse.json(
      { error: "Impossible d'enregistrer votre inscription pour le moment." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: "live",
      message:
        "Vous êtes inscrit à la bêta PayRescue (-50 % à vie). Nous vous contactons sous 24h pour connecter votre compte Stripe.",
    },
    { status: 201 }
  );
}
