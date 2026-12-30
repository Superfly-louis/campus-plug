-- Buyer/vendor reports for App Store user-generated content rules.
create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null,
  target_id uuid not null,
  reason text not null,
  details text,
  created_at timestamptz not null default now(),
  constraint content_reports_target_type_check check (target_type in ('product', 'shop')),
  constraint content_reports_reason_length check (char_length(reason) between 1 and 80),
  constraint content_reports_details_length check (details is null or char_length(details) between 1 and 500)
);

create index content_reports_created_at_idx on public.content_reports (created_at desc);
create index content_reports_target_idx on public.content_reports (target_type, target_id);

alter table public.content_reports enable row level security;

create policy content_reports_insert_own
on public.content_reports
for insert
to authenticated
with check (reporter_id = (select auth.uid()));

create policy content_reports_select_admin
on public.content_reports
for select
to authenticated
using ((select public.is_admin()));

revoke update, delete on table public.content_reports from public, anon, authenticated;
grant select, insert on table public.content_reports to authenticated;

create function public.report_content(
  p_target_type text,
  p_target_id uuid,
  p_reason text,
  p_details text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reporter uuid := (select auth.uid());
  v_id uuid;
  v_reason text := trim(p_reason);
  v_details text := nullif(trim(coalesce(p_details, '')), '');
begin
  if v_reporter is null then
    raise exception 'Sign in to continue.';
  end if;

  if p_target_type not in ('product', 'shop') then
    raise exception 'Choose a product or shop to report.';
  end if;

  if p_target_id is null then
    raise exception 'Choose something to report.';
  end if;

  if v_reason is null or char_length(v_reason) < 1 or char_length(v_reason) > 80 then
    raise exception 'Choose a reason for the report.';
  end if;

  if v_details is not null and char_length(v_details) > 500 then
    raise exception 'Keep the details under 500 characters.';
  end if;

  if p_target_type = 'product' then
    if not exists (select 1 from public.products where id = p_target_id) then
      raise exception 'That product could not be found.';
    end if;
  else
    if not exists (select 1 from public.vendors where id = p_target_id) then
      raise exception 'That shop could not be found.';
    end if;
  end if;

  insert into public.content_reports (reporter_id, target_type, target_id, reason, details)
  values (v_reporter, p_target_type, p_target_id, v_reason, v_details)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.report_content(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.report_content(text, uuid, text, text) to authenticated;

comment on table public.content_reports is
  'User reports of products or shops. Inserts by the reporter; admins can read.';
