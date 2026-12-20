import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { timingSafeStringEqual } from "@/lib/card-token";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const SignupSchema = z.object({
  email: z.string().trim().email("Adresse email invalide."),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
    .max(128),
  inviteCode: z.string().trim().min(1, "Un code d'invitation bêta est requis."),
});

export async function POST(request: Request) {
  const rl = checkRateLimit({
    key: `signup:${getClientIp(request)}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives d'inscription. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = SignupSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  // Fail-closed: if BETA_INVITE_CODE is not configured, public signups are blocked.
  const expectedInviteCode = await getRuntimeVar("BETA_INVITE_CODE");
  if (
    !expectedInviteCode ||
    !timingSafeStringEqual(parsed.data.inviteCode, expectedInviteCode)
  ) {
    return NextResponse.json(
      {
        error:
          "Code d'invitation bêta invalide. Inscrivez-vous sur la liste d'attente pour recevoir votre accès.",
      },
      { status: 403 }
    );
  }

  const admin = await createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Service d'authentification indisponible." },
      { status: 503 }
    );
  }

  const { error } = await admin.auth.admin.createUser({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    email_confirm: true,
  });

  if (error) {
    return NextResponse.json(
      { error: "Impossible de créer ce compte (email déjà utilisé ou invalide)." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
