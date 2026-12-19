import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getOrCreateUserOrganization } from "@/lib/org";
import { isAllowedVipWebhookUrl } from "@/lib/alerts";

const UpdateOrgSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(80),
  vipThresholdEuros: z.number().int().min(0).max(100_000),
  vipWebhookUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || isAllowedVipWebhookUrl(val),
      "Seuls les webhooks HTTPS officiels Slack (hooks.slack.com) ou Discord (discord.com/api/webhooks) sont autorisés."
    ),
});

export async function PATCH(request: Request) {
  const authSupabase = await createServerSupabase();
  if (!authSupabase) {
    return NextResponse.json({ error: "Auth non configurée." }, { status: 503 });
  }

  const {
    data: { user },
  } = await authSupabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = UpdateOrgSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const org = await getOrCreateUserOrganization({
    userId: user.id,
    email: user.email,
  });

  const admin = await createAdminClient();
  if (!org || !admin) {
    return NextResponse.json({ error: "Organisation introuvable." }, { status: 500 });
  }

  const { error } = await admin
    .from("organizations")
    .update({
      name: parsed.data.name,
      vip_threshold_cents: parsed.data.vipThresholdEuros * 100,
      vip_webhook_url: parsed.data.vipWebhookUrl || null,
    })
    .eq("id", org.id);

  if (error) {
    return NextResponse.json(
      { error: "Impossible de sauvegarder les paramètres." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
