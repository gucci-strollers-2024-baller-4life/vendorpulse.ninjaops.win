-- USAspending.gov federal award recipient support.
alter table public.vendors
  add column if not exists uei text unique,
  add column if not exists usaspending_recipient_id text unique;

create table if not exists public.vendor_awards (
  id uuid primary key default gen_random_uuid(),
  award_id text not null unique,
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  award_amount numeric(20,2),
  award_type text,
  awarding_agency text,
  awarding_sub_agency text,
  naics text,
  start_date date,
  end_date date,
  last_modified_date date,
  source_url text not null check (source_url ~* '^https://'),
  retrieved_at timestamptz not null default now(),
  raw_public_fields jsonb not null default '{}'::jsonb
);
create index if not exists vendor_awards_vendor_idx on public.vendor_awards(vendor_id, last_modified_date desc);
create index if not exists vendor_awards_agency_idx on public.vendor_awards(awarding_agency);
alter table public.vendor_awards enable row level security;
drop policy if exists "VendorPulse admins manage award records" on public.vendor_awards;
create policy "VendorPulse admins manage award records" on public.vendor_awards
  for all to authenticated
  using (public.is_vendorpulse_admin())
  with check (public.is_vendorpulse_admin());

