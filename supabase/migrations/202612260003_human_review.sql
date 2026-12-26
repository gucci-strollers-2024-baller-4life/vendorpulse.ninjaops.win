-- Human evidence review and gated vendor verification.
alter table public.vendor_sources
  add column if not exists review_notes text,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz;

create or replace function public.review_vendor_source(p_source_id uuid, p_notes text)
returns boolean
language plpgsql
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_vendorpulse_admin() then
    raise exception 'Administrator access required';
  end if;
  if length(trim(coalesce(p_notes, ''))) < 12 then
    raise exception 'Review notes must explain what was checked (at least 12 characters)';
  end if;
  update public.vendor_sources
     set review_status = 'reviewed',
         review_notes = trim(p_notes),
         reviewed_by = auth.uid(),
         reviewed_at = now()
   where id = p_source_id;
  if not found then
    raise exception 'Source not found or not accessible';
  end if;
  return true;
end;
$$;
revoke all on function public.review_vendor_source(uuid,text) from public;
grant execute on function public.review_vendor_source(uuid,text) to authenticated;

create or replace function public.set_vendor_verification_status(p_vendor_id uuid, p_status text, p_notes text)
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_vendorpulse_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_status not in ('needs_review','verified','inactive','unverified') then
    raise exception 'Invalid verification status';
  end if;
  if length(trim(coalesce(p_notes, ''))) < 12 then
    raise exception 'Verification notes must explain the decision (at least 12 characters)';
  end if;
  if p_status = 'verified' and not exists (
    select 1 from public.vendor_sources s
    where s.vendor_id = p_vendor_id and s.review_status = 'reviewed'
      and s.reviewed_at is not null and s.reviewed_by is not null
  ) then
    raise exception 'At least one source must be human-reviewed before vendor verification';
  end if;
  update public.vendors
     set verification_status = p_status
   where id = p_vendor_id;
  if not found then
    raise exception 'Vendor not found or not accessible';
  end if;
  insert into public.verification_events(entity_type, entity_id, event_type, event_data, actor_id)
  values ('vendor', p_vendor_id, 'verification_status_changed',
    jsonb_build_object('status',p_status,'notes',trim(p_notes)),auth.uid());
  return true;
end;
$$;
revoke all on function public.set_vendor_verification_status(uuid,text,text) from public;
grant execute on function public.set_vendor_verification_status(uuid,text,text) to authenticated;

create or replace function public.audit_vendor_source_review()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if old.review_status is distinct from new.review_status then
    insert into public.verification_events(entity_type,entity_id,event_type,event_data,actor_id)
    values ('source',new.id,'source_review_status_changed',
      jsonb_build_object('from',old.review_status,'to',new.review_status,'notes',new.review_notes),
      auth.uid());
  end if;
  return new;
end;
$$;
revoke all on function public.audit_vendor_source_review() from public;
drop trigger if exists vendor_sources_review_audit on public.vendor_sources;
create trigger vendor_sources_review_audit
after update of review_status on public.vendor_sources
for each row execute function public.audit_vendor_source_review();

