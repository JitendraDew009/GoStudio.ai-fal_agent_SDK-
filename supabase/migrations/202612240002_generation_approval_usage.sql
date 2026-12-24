begin;

alter table studio_private.generation_jobs
  add column if not exists approved boolean not null default true;
alter table studio_private.generation_jobs
  add column if not exists usage_count integer not null default 1 check (usage_count >= 0);

create or replace function public.studio_generation_ledger(action text, args jsonb default '{}'::jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  job studio_private.generation_jobs%rowtype;
  owner_id uuid;
  operation_id uuid;
  lease_id uuid;
  current_time_stamp timestamptz;
  daily_limit integer;
begin
  if action = 'ready' then
    perform 1 from studio_private.generation_jobs limit 1;
    return coalesce((select to_jsonb(enabled) from studio_private.generation_settings where singleton), 'false'::jsonb);
  end if;

  if action = 'reserve' then
    owner_id := (args->>'owner')::uuid;
    operation_id := (args->>'id')::uuid;
    daily_limit := (args->>'limit')::integer;
    if args->>'approved' is distinct from 'true' then
      return jsonb_build_object('error', 'User approval is required before generation.');
    end if;
    perform pg_catalog.pg_advisory_xact_lock(549043111, 1);
    if not exists (select 1 from studio_private.generation_settings where singleton and enabled) then
      return jsonb_build_object('error', 'Hosted generation is disabled.');
    end if;
    current_time_stamp := pg_catalog.clock_timestamp();
    delete from studio_private.generation_jobs
      where phase = 'upload' and started < current_time_stamp - interval '5 minutes';
    select * into job from studio_private.generation_jobs where id = operation_id;
    if found then
      if job.owner <> owner_id or job.fingerprint is distinct from args->>'fingerprint' then
        return jsonb_build_object('error', 'Operation does not match the approved edit.');
      end if;
      if job.request is not null then
        return jsonb_build_object('requestId', job.request);
      end if;
      if job.phase = 'rejected' then
        return jsonb_build_object('error', 'Request was rejected. Start a new approved edit.');
      end if;
      return jsonb_build_object('error', 'Submission pending or unconfirmed. Check the existing job before retrying.');
    end if;
    if exists (select 1 from studio_private.generation_jobs
      where owner = owner_id and phase in ('upload', 'submitting', 'queued')) then
      return jsonb_build_object('error', 'An edit is still pending. Resume that edit first.');
    end if;
    if daily_limit is null or daily_limit <= 0 or
      (select coalesce(sum(usage_count), 0) from studio_private.generation_jobs
        where started >= current_time_stamp - interval '24 hours'
        or phase in ('submitting', 'queued')) >= daily_limit then
      return jsonb_build_object('error', 'The daily generation limit has been reached.');
    end if;
    lease_id := pg_catalog.gen_random_uuid();
    insert into studio_private.generation_jobs
      (id, owner, fingerprint, phase, lease, started, request, approved, usage_count)
      values (operation_id, owner_id, args->>'fingerprint', 'upload', lease_id, current_time_stamp, null, true, 1);
    return jsonb_build_object('lease', lease_id);
  end if;

  if action = 'owns' then
    return to_jsonb(exists(select 1 from studio_private.generation_jobs
      where owner = (args->>'owner')::uuid and request = args->>'request'));
  end if;
  if action = 'finish' and args->>'phase' in ('completed', 'failed') then
    update studio_private.generation_jobs set phase = args->>'phase'
      where owner = (args->>'owner')::uuid and request = args->>'request' and phase = 'queued';
    return 'true'::jsonb;
  end if;

  lease_id := (args->>'lease')::uuid;
  if action = 'abandon' then
    delete from studio_private.generation_jobs where lease = lease_id and phase = 'upload';
    return 'true'::jsonb;
  elsif action = 'rejected' then
    update studio_private.generation_jobs set phase = 'rejected'
      where lease = lease_id and phase = 'submitting';
  elsif action = 'submitting' then
    if not exists (select 1 from studio_private.generation_settings where singleton and enabled for share) then
      raise exception 'Hosted generation is disabled';
    end if;
    update studio_private.generation_jobs set phase = 'submitting', started = pg_catalog.clock_timestamp()
      where lease = lease_id and phase = 'upload' and started >= pg_catalog.clock_timestamp() - interval '5 minutes';
  elsif action = 'accept' then
    update studio_private.generation_jobs set phase = 'queued', request = args->>'request'
      where lease = lease_id and phase = 'submitting';
  else
    raise exception 'Invalid generation ledger action';
  end if;
  if not found then raise exception 'Invalid generation job transition'; end if;
  return 'true'::jsonb;
end;
$$;

revoke all on function public.studio_generation_ledger(text, jsonb)
  from public, anon, authenticated;
grant execute on function public.studio_generation_ledger(text, jsonb)
  to service_role;

commit;
