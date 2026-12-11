-- MAHARAJ JI RAM JYOTI — authenticated Jaap controls
-- Apply after migrations 0001 and 0002.

-- Reset only the in-progress Mala counter. Historical Jaap totals remain unchanged.
create or replace function public.reset_current_mala()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_stats public.jaap_stats%rowtype;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  insert into public.jaap_stats(user_id) values (v_user) on conflict (user_id) do nothing;
  update public.jaap_stats
    set current_mala_count = 0, updated_at = now()
    where user_id = v_user
    returning * into v_stats;
  return jsonb_build_object(
    'total_jaap', v_stats.total_jaap,
    'total_mala', v_stats.total_mala,
    'current_mala_count', v_stats.current_mala_count,
    'total_jyoti', v_stats.total_jyoti
  );
end;
$$;
revoke all on function public.reset_current_mala() from public;
grant execute on function public.reset_current_mala() to authenticated;

-- Keep guest-import snapshots bounded and reject malformed daily counts.
create or replace function public.import_guest_jaap_snapshot(
  p_migration_id uuid,
  p_snapshot jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_total bigint;
  v_mala bigint;
  v_jyoti bigint;
  v_current integer;
  v_daily jsonb;
  v_day record;
  v_existing public.jaap_stats%rowtype;
  v_combined integer;
  v_new_mala boolean;
  v_imported_id uuid;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_migration_id is null then raise exception 'Migration ID is required'; end if;
  if jsonb_typeof(p_snapshot) <> 'object' then raise exception 'Snapshot must be an object'; end if;

  v_total := coalesce((p_snapshot ->> 'totalJaap')::bigint, 0);
  v_mala := coalesce((p_snapshot ->> 'totalMala')::bigint, 0);
  v_jyoti := coalesce((p_snapshot ->> 'totalJyoti')::bigint, 0);
  v_current := coalesce((p_snapshot ->> 'currentMalaCount')::integer, 0);
  v_daily := coalesce(p_snapshot -> 'dailyCounts', '{}'::jsonb);

  if v_total < 0 or v_total > 1000000000 or v_mala < 0 or v_jyoti < 0 or v_current < 0 or v_current > 107 then
    raise exception 'Invalid Jaap snapshot values';
  end if;
  if v_mala <> v_jyoti or v_mala > floor(v_total / 108.0) then
    raise exception 'Inconsistent Mala/Jyoti totals';
  end if;
  if jsonb_typeof(v_daily) <> 'object' then raise exception 'Daily counts must be an object'; end if;
  if jsonb_object_length(v_daily) > 4000 then raise exception 'Daily history is too large'; end if;
  if exists (select 1 from jsonb_each(v_daily) e where e.key !~ '^\d{4}-\d{2}-\d{2}$' or jsonb_typeof(e.value) <> 'number' or (e.value::text)::bigint < 0) then
    raise exception 'Invalid daily Jaap entry';
  end if;
  if coalesce((select sum((value::text)::bigint) from jsonb_each(v_daily)), 0) <> v_total then
    raise exception 'Daily Jaap history does not match total Jaap';
  end if;

  insert into public.jaap_stats(user_id) values (v_user) on conflict (user_id) do nothing;
  select * into v_existing from public.jaap_stats where user_id = v_user for update;

  insert into public.guest_jaap_imports(user_id, migration_id, imported_total_jaap)
  values (v_user, p_migration_id, v_total)
  on conflict (user_id, migration_id) do nothing
  returning id into v_imported_id;

  if v_imported_id is null then
    return jsonb_build_object('duplicate', true, 'total_jaap', v_existing.total_jaap,
      'total_mala', v_existing.total_mala, 'current_mala_count', v_existing.current_mala_count,
      'total_jyoti', v_existing.total_jyoti);
  end if;

  v_combined := v_existing.current_mala_count + v_current;
  v_new_mala := v_combined >= 108;

  update public.jaap_stats
  set total_jaap = total_jaap + v_total,
      total_mala = total_mala + v_mala + case when v_new_mala then 1 else 0 end,
      total_jyoti = total_jyoti + v_jyoti + case when v_new_mala then 1 else 0 end,
      current_mala_count = v_combined % 108,
      updated_at = now()
  where user_id = v_user
  returning * into v_existing;

  for v_day in select key, value from jsonb_each_text(v_daily) loop
    insert into public.daily_jaap_stats(user_id, jaap_date, jaap_count)
    values (v_user, v_day.key::date, v_day.value::bigint)
    on conflict (user_id, jaap_date)
    do update set jaap_count = public.daily_jaap_stats.jaap_count + excluded.jaap_count,
                  updated_at = now();
  end loop;

  if v_new_mala then
    insert into public.mala_completions(user_id, completion_number, jaap_count)
    values (v_user, v_existing.total_mala, 108);
  end if;

  return jsonb_build_object('duplicate', false, 'imported_total_jaap', v_total,
    'total_jaap', v_existing.total_jaap, 'total_mala', v_existing.total_mala,
    'current_mala_count', v_existing.current_mala_count, 'total_jyoti', v_existing.total_jyoti);
end;
$$;
revoke all on function public.import_guest_jaap_snapshot(uuid, jsonb) from public;
grant execute on function public.import_guest_jaap_snapshot(uuid, jsonb) to authenticated;
