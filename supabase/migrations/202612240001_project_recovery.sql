begin;

create table public.studio_projects (
  id uuid primary key,
  owner text not null check (owner ~ '^[a-f0-9]{64}$'),
  payload jsonb not null check (pg_catalog.jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default pg_catalog.clock_timestamp(),
  check (payload->>'id' = id::text)
);
alter table public.studio_projects enable row level security;
revoke all on public.studio_projects from public, anon, authenticated;
grant select, insert, update, delete on public.studio_projects to service_role;

create function public.studio_save_project(
  p_id uuid,
  p_owner text,
  p_payload jsonb
)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  affected integer;
begin
  insert into public.studio_projects (id, owner, payload)
    values (p_id, p_owner, p_payload)
    on conflict (id) do update
      set payload = excluded.payload,
          updated_at = pg_catalog.clock_timestamp()
      where public.studio_projects.owner = excluded.owner;
  get diagnostics affected = row_count;
  return affected = 1;
end;
$$;
revoke all on function public.studio_save_project(uuid, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.studio_save_project(uuid, text, jsonb)
  to service_role;

commit;
