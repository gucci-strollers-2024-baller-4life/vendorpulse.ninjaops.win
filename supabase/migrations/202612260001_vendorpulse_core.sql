-- VendorPulse secure multi-layer data foundation.
-- Apply with Supabase migrations. RLS is the security boundary; the browser anon key is never a secret.

create extension if not exists pgcrypto;

create table if not exists public.vendorpulse_admins (
  email text primary key check (email = lower(trim(email))),
  created_at timestamptz not null default now()
);
alter table public.vendorpulse_admins enable row level security;
revoke all on public.vendorpulse_admins from anon, authenticated;

create or replace function public.is_vendorpulse_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.vendorpulse_admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_vendorpulse_admin() from public;
grant execute on function public.is_vendorpulse_admin() to authenticated;

create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 180),
  trade text not null default 'Other',
  city text,
  state text check (state is null or state ~ '^[A-Z]{2}$'),
  service_area text,
  website text,
  public_email text,
  public_phone text,
  years_established integer check (years_established is null or years_established between 1600 and 2100),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','needs_review','verified','inactive')),
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vendors_name_search_idx on public.vendors using gin (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(trade,'') || ' ' || coalesce(city,'') || ' ' || coalesce(state,'')));
create index if not exists vendors_state_trade_idx on public.vendors(state, trade);
alter table public.vendors enable row level security;
drop policy if exists "VendorPulse admins manage vendors" on public.vendors;
create policy "VendorPulse admins manage vendors" on public.vendors
  for all to authenticated
  using (public.is_vendorpulse_admin())
  with check (public.is_vendorpulse_admin());

create table if not exists public.vendor_sources (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  source_url text not null check (source_url ~* '^https://'),
  title text,
  source_type text not null default 'admin_submitted',
  monitoring_enabled boolean not null default false,
  http_status integer,
  last_checked_at timestamptz,
  next_check_at timestamptz,
  content_sha256 text,
  change_detected boolean not null default false,
  review_status text not null default 'pending'
    check (review_status in ('pending','queued','checked','needs_review','reviewed','error')),
  ai_status text not null default 'not_configured'
    check (ai_status in ('not_configured','summarized','error','not_needed')),
  ai_summary text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(vendor_id, source_url)
);
create index if not exists vendor_sources_due_idx on public.vendor_sources(monitoring_enabled, next_check_at);
create index if not exists vendor_sources_review_idx on public.vendor_sources(review_status, change_detected);
alter table public.vendor_sources enable row level security;
drop policy if exists "VendorPulse admins manage vendor sources" on public.vendor_sources;
create policy "VendorPulse admins manage vendor sources" on public.vendor_sources
  for all to authenticated
  using (public.is_vendorpulse_admin())
  with check (public.is_vendorpulse_admin());

create table if not exists public.vendor_claims (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  source_id uuid references public.vendor_sources(id) on delete set null,
  claim text not null check (length(trim(claim)) between 1 and 2000),
  claim_type text not null default 'general',
  confidence numeric(4,3) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  review_status text not null default 'unverified'
    check (review_status in ('unverified','needs_review','verified','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists vendor_claims_vendor_idx on public.vendor_claims(vendor_id, review_status);
alter table public.vendor_claims enable row level security;
drop policy if exists "VendorPulse admins manage claims" on public.vendor_claims;
create policy "VendorPulse admins manage claims" on public.vendor_claims
  for all to authenticated
  using (public.is_vendorpulse_admin())
  with check (public.is_vendorpulse_admin());

create table if not exists public.verification_events (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('vendor','source','claim','system')),
  entity_id uuid,
  event_type text not null,
  event_data jsonb not null default '{}'::jsonb,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists verification_events_entity_idx on public.verification_events(entity_type, entity_id, created_at desc);
alter table public.verification_events enable row level security;
drop policy if exists "VendorPulse admins read audit events" on public.verification_events;
create policy "VendorPulse admins read audit events" on public.verification_events
  for select to authenticated using (public.is_vendorpulse_admin());

create table if not exists public.monitored_services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  endpoint_url text not null check (endpoint_url ~* '^https://'),
  service_type text not null default 'http',
  enabled boolean not null default true,
  expected_status_min integer not null default 200,
  expected_status_max integer not null default 399,
  last_checked_at timestamptz,
  last_status integer,
  last_latency_ms integer,
  last_error text,
  created_at timestamptz not null default now()
);
alter table public.monitored_services enable row level security;
drop policy if exists "VendorPulse admins manage monitored services" on public.monitored_services;
create policy "VendorPulse admins manage monitored services" on public.monitored_services
  for all to authenticated
  using (public.is_vendorpulse_admin())
  with check (public.is_vendorpulse_admin());

create table if not exists public.service_observations (
  id bigint generated always as identity primary key,
  service_id uuid not null references public.monitored_services(id) on delete cascade,
  observed_at timestamptz not null default now(),
  http_status integer,
  latency_ms integer,
  ok boolean not null,
  error text
);
create index if not exists service_observations_service_time_idx on public.service_observations(service_id, observed_at desc);
alter table public.service_observations enable row level security;
drop policy if exists "VendorPulse admins read service observations" on public.service_observations;
create policy "VendorPulse admins read service observations" on public.service_observations
  for select to authenticated using (public.is_vendorpulse_admin());

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists vendors_set_updated_at on public.vendors;
create trigger vendors_set_updated_at before update on public.vendors
for each row execute function public.set_updated_at();
drop trigger if exists vendor_sources_set_updated_at on public.vendor_sources;
create trigger vendor_sources_set_updated_at before update on public.vendor_sources
for each row execute function public.set_updated_at();

-- No vendor companies are seeded: records must come from real evidence.
-- Add the initial administrator after inviting/verifying the account in Supabase Auth:
-- INSERT INTO public.vendorpulse_admins(email) VALUES (lower('ADMIN_EMAIL_HERE'))
-- ON CONFLICT (email) DO NOTHING;
-- Never put the service-role key in the web app or any VITE_* variable.
