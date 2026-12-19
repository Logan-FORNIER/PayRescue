-- =============================================================================
-- PayRescue — Supabase PostgreSQL Schema
-- Financial rules enforced:
--   1. All monetary amounts stored as BIGINT integer minor units (*_cents).
--   2. Explicit ISO-4217 currency code (CHAR(3)) alongside every amount.
--   3. Strict webhook idempotency via stripe_event_id primary key.
--   4. Row Level Security (RLS) enabled on all tenant tables.
-- =============================================================================

create extension if not exists "pgcrypto";

-- Helper trigger for updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. Beta Waitlist Leads (Landing page validation)
-- -----------------------------------------------------------------------------
create table if not exists public.waitlist_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  company_name text,
  mrr_band text not null check (mrr_band in ('under_5k', '5k_20k', '20k_100k', 'over_100k')),
  stripe_used boolean not null default true,
  source text not null default 'landing_page',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.waitlist_leads enable row level security;

-- Inserts happen via server API route (service role); no public reads.
create policy "waitlist_no_public_read"
  on public.waitlist_leads
  for select
  using (false);

-- -----------------------------------------------------------------------------
-- 2. Organizations (SaaS Tenants)
-- -----------------------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  brand_color text not null default '#1D4ED8' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  logo_url text,
  plan_tier text not null default 'trial' check (plan_tier in ('trial', 'starter', 'growth', 'scale')),
  billing_stripe_customer_id text unique,
  billing_subscription_status text not null default 'trialing',
  vip_threshold_cents bigint not null default 10000 check (vip_threshold_cents >= 0),
  vip_webhook_url text,
  default_currency char(3) not null default 'EUR' check (default_currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_organizations_owner_user_id
  on public.organizations (owner_user_id);

drop trigger if exists trg_organizations_updated_at on public.organizations;
create trigger trg_organizations_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

alter table public.organizations enable row level security;

create policy "organizations_owner_all"
  on public.organizations
  for all
  using ((select auth.uid()) = owner_user_id)
  with check ((select auth.uid()) = owner_user_id);

-- -----------------------------------------------------------------------------
-- 3. Stripe Connect Accounts
-- -----------------------------------------------------------------------------
create table if not exists public.stripe_connections (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  stripe_account_id text not null unique,
  access_token_encrypted text not null,
  refresh_token_encrypted text,
  livemode boolean not null default false,
  connected_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_stripe_connections_org_id
  on public.stripe_connections (org_id);

drop trigger if exists trg_stripe_connections_updated_at on public.stripe_connections;
create trigger trg_stripe_connections_updated_at
  before update on public.stripe_connections
  for each row execute function public.set_updated_at();

alter table public.stripe_connections enable row level security;

create policy "stripe_connections_org_owner_select"
  on public.stripe_connections
  for select
  using (
    exists (
      select 1 from public.organizations o
      where o.id = stripe_connections.org_id
        and o.owner_user_id = (select auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 4. Webhook Events Ledger (Append-only Idempotency Store)
-- -----------------------------------------------------------------------------
create table if not exists public.webhook_events (
  stripe_event_id text primary key,
  org_id uuid references public.organizations (id) on delete set null,
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz
);

create index if not exists idx_webhook_events_org_id
  on public.webhook_events (org_id)
  where org_id is not null;

alter table public.webhook_events enable row level security;

create policy "webhook_events_no_client_access"
  on public.webhook_events
  for all
  using (false);

-- -----------------------------------------------------------------------------
-- 5. Recovery Cases (Failed Stripe Invoices)
-- -----------------------------------------------------------------------------
create table if not exists public.recovery_cases (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  stripe_invoice_id text not null unique,
  stripe_customer_id text not null,
  stripe_subscription_id text,
  customer_email text not null,
  customer_name text,
  customer_locale text not null default 'fr',
  amount_due_cents bigint not null check (amount_due_cents > 0),
  recovered_amount_cents bigint not null default 0 check (recovered_amount_cents >= 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  decline_code text not null default 'generic_decline',
  decline_category text not null check (decline_category in ('soft_funds', 'expired_card', 'hard_decline')),
  status text not null default 'recovering' check (status in ('recovering', 'recovered', 'failed', 'canceled')),
  is_vip boolean not null default false,
  hosted_invoice_url text,
  attempt_count integer not null default 1 check (attempt_count >= 1),
  created_at timestamptz not null default timezone('utc', now()),
  resolved_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_recovery_cases_org_status
  on public.recovery_cases (org_id, status, created_at desc);

drop trigger if exists trg_recovery_cases_updated_at on public.recovery_cases;
create trigger trg_recovery_cases_updated_at
  before update on public.recovery_cases
  for each row execute function public.set_updated_at();

alter table public.recovery_cases enable row level security;

create policy "recovery_cases_org_owner_select"
  on public.recovery_cases
  for select
  using (
    exists (
      select 1 from public.organizations o
      where o.id = recovery_cases.org_id
        and o.owner_user_id = (select auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Dunning Actions Queue (Emails, Smart Retries, VIP Alerts)
-- -----------------------------------------------------------------------------
create table if not exists public.dunning_actions (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.recovery_cases (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  action_type text not null check (action_type in ('email', 'stripe_retry', 'vip_alert')),
  step_index integer not null check (step_index >= 0),
  status text not null default 'scheduled' check (status in ('scheduled', 'sent', 'skipped', 'failed')),
  scheduled_for timestamptz not null,
  executed_at timestamptz,
  provider_message_id text,
  error_message text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_dunning_actions_pending_queue
  on public.dunning_actions (scheduled_for asc)
  where status = 'scheduled';

create index if not exists idx_dunning_actions_case_id
  on public.dunning_actions (case_id);

alter table public.dunning_actions enable row level security;

create policy "dunning_actions_org_owner_select"
  on public.dunning_actions
  for select
  using (
    exists (
      select 1 from public.organizations o
      where o.id = dunning_actions.org_id
        and o.owner_user_id = (select auth.uid())
    )
  );
