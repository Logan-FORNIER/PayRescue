import { createAdminClient } from "@/lib/supabase/admin";

export interface OrganizationRecord {
  readonly id: string;
  readonly owner_user_id: string;
  readonly name: string;
  readonly brand_color: string;
  readonly plan_tier: "trial" | "starter" | "growth" | "scale";
  readonly vip_threshold_cents: number;
  readonly vip_webhook_url: string | null;
  readonly default_currency: string;
}

export async function getOrCreateUserOrganization(params: {
  userId: string;
  email: string | undefined;
}): Promise<OrganizationRecord | null> {
  const supabase = await createAdminClient();
  if (!supabase) return null;

  const { data: existing } = await supabase
    .from("organizations")
    .select(
      "id, owner_user_id, name, brand_color, plan_tier, vip_threshold_cents, vip_webhook_url, default_currency"
    )
    .eq("owner_user_id", params.userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) {
    return existing as unknown as OrganizationRecord;
  }

  const defaultName = params.email
    ? params.email.split("@")[0]?.slice(0, 40) || "Mon espace"
    : "Mon espace";

  const { data: created, error } = await supabase
    .from("organizations")
    .insert({
      owner_user_id: params.userId,
      name: defaultName,
      vip_threshold_cents: 10000,
      default_currency: "EUR",
    })
    .select(
      "id, owner_user_id, name, brand_color, plan_tier, vip_threshold_cents, vip_webhook_url, default_currency"
    )
    .single();

  if (error || !created) {
    return null;
  }

  return created as unknown as OrganizationRecord;
}
