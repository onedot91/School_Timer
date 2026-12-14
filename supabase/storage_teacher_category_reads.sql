begin;
set local lock_timeout='2s';
set local statement_timeout='8s';

do $guard$
begin
  if not exists (select 1 from pg_proc where oid='public.storage_load_teacher_changes_v2(jsonb)'::regprocedure
    and md5(prosrc) in ('53eead7de95d3a70bfa9e8b89576cc96','f80daeb59cbaa13861b4feb3090ee432')) then
    raise exception 'STORAGE_TEACHER_CATEGORY_VERSION_MISMATCH';
  end if;
end;
$guard$;

create or replace function public.storage_load_teacher_changes_v2(p_known jsonb default null) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,public set jit=off as $fn$
declare manifest jsonb; selectors jsonb; students jsonb; selected_scope jsonb; snapshot jsonb;
  since timestamptz:=public.storage_teacher_history_since();
begin
  if p_known is not null and (jsonb_typeof(p_known)<>'object' or octet_length(p_known::text)>32768) then
    raise exception 'STORAGE_INVALID_READ_MANIFEST';
  end if;
  if exists(select 1 from public.storage_resources where category !~ '^[A-Za-z][A-Za-z0-9]*$') then
    return jsonb_build_object('manifest','{}'::jsonb,'snapshot',public.storage_load_snapshot_recent_history(since),'complete',true,'historySince',since);
  end if;
  -- Match the existing jsonb array text byte for byte without materializing its JSONB tree.
  select coalesce(jsonb_object_agg(key,digest),'{}'::jsonb) into manifest from (
    select 'resource:'||category key, md5('['||string_agg(
      '['||to_json(resource_key)::text||', '||revision::text||', '||deleted::text||']', ', ' order by resource_key)||']') digest
    from public.storage_resources where category<>'root' group by category
    union all
    select 'wallet:'||student_number,md5(revision::text) from public.wallet_accounts
  ) versions;
  if p_known is null then
    snapshot:=public.storage_load_snapshot_recent_history(since);
  elsif p_known=manifest then
    selected_scope:=jsonb_build_object('resources','[]'::jsonb,'wallets','[]'::jsonb,'history','[]'::jsonb,'writeResources','[]'::jsonb,'writeWallets','[]'::jsonb);
    select jsonb_build_object('kind','scoped','scope',selected_scope,'resources',jsonb_build_array(to_jsonb(r)),
      'wallets','[]'::jsonb,'history','[]'::jsonb,'deletedKeys','[]'::jsonb,'orderingBounds','{}'::jsonb,
      'revisions',jsonb_build_object('',r.revision),'updated_at',public.storage_load_updated_at())
      into snapshot from public.storage_resources r where resource_key='' and not deleted;
  else
    select coalesce(jsonb_agg(jsonb_build_object('path','/'||substring(key from 10))),'[]'::jsonb)
      into selectors from jsonb_each_text(manifest) where starts_with(key,'resource:') and (p_known->>key is distinct from value);
    select coalesce(jsonb_agg(substring(key from 8)::integer),'[]'::jsonb)
      into students from jsonb_each_text(manifest) where starts_with(key,'wallet:') and (p_known->>key is distinct from value);
    selected_scope:=jsonb_build_object('resources',selectors,'wallets',students,'history',students,'writeResources','[]'::jsonb,'writeWallets','[]'::jsonb);
    -- Teacher selectors always cover whole categories. Keep only keys and metadata
    -- while assembling revisions, then fetch live payloads once for the response.
    perform public.storage_validate_scope(selected_scope);
    with roots as (
      select value->>'path' key from jsonb_array_elements(selectors)
      union select ''
      union select '/currencyBalances' where jsonb_array_length(students)>0
      union select '/currencyHistory' where jsonb_array_length(students)>0
      union select '/currencyHistory/'||(value#>>'{}') from jsonb_array_elements(students)
    ), nodes as materialized (
      select resource_key,category,owner_number,revision,deleted,
        value->>'parentKey' parent_key,value->>'kind' kind
      from public.storage_resources
      where category in (select substring(value->>'path' from 2) from jsonb_array_elements(selectors))
        or (resource_key in (select key from roots) and value->>'kind' in ('object','array'))
    ), synthetic as (
      select key resource_key,split_part(key,'/',2) category,
        case when key ~ '^/currencyHistory/[0-9]+$' then split_part(key,'/',3)::integer else null end owner_number,
        jsonb_build_object('kind',case when key ~ '^/currencyHistory/[0-9]+$' then 'array' else 'object' end,
          'parentKey',case when key='' then null when key ~ '^/currencyHistory/[0-9]+$' then '/currencyHistory' else '' end,
          'member',case when key='' then '' when key ~ '^/currencyHistory/[0-9]+$' then split_part(key,'/',3) else substring(key from 2) end) value
      from roots where (key='' or key='/currencyBalances' or key='/currencyHistory' or key ~ '^/currencyHistory/[0-9]+$')
        and not exists(select 1 from public.storage_resources r where r.resource_key=key and not deleted)
    ), wallet_students as (
      select (value#>>'{}')::integer student_number from jsonb_array_elements(selected_scope->'wallets')
    ), revision_keys(key) as (
      select resource_key from nodes
      union select key from roots
      union select 'wallet:'||student_number from wallet_students
      union select 'scope:'||category||':all' from nodes
      union select 'scope:'||category||':'||coalesce(owner_number::text,'shared') from nodes
      union select 'collection:'||parent_key from nodes where parent_key is not null
      union select 'collection:'||(value->>'path') from jsonb_array_elements(selected_scope->'resources')
      union select 'scope:'||split_part(value->>'path','/',2)||':all' from jsonb_array_elements(selected_scope->'resources')
    ), versions as (
      select keys.key,coalesce(r.revision,w.revision,s.revision,0) revision from revision_keys keys
      left join public.storage_resources r on r.resource_key=keys.key
      left join public.wallet_accounts w on keys.key='wallet:'||w.student_number
      left join public.storage_scopes s on s.scope_key=keys.key
    ), array_parents as (
      select resource_key key from nodes where kind='array' and not deleted
    ), bounds as (
      select p.key,coalesce(min((r.value->>'order')::double precision),0) minimum,coalesce(max((r.value->>'order')::double precision),0) maximum
      from array_parents p left join public.storage_resources r on r.value->>'parentKey'=p.key and not r.deleted group by p.key
    )
    select jsonb_build_object(
      'kind','scoped','scope',selected_scope,'readMarker',public.storage_read_marker(),'readVersion',md5(jsonb_build_array(selected_scope,
        (select updated_at from public.storage_control where singleton),
        coalesce((select jsonb_agg(jsonb_build_array(key,revision,deleted) order by key) from (
          select resource_key key,revision,deleted from nodes
          union all
          select 'wallet:'||student_number,revision,false from public.wallet_accounts
          where student_number in(select student_number from wallet_students)
        ) read_versions),'[]'::jsonb))::text),
      'resources',coalesce((select jsonb_agg(to_jsonb(r)) from nodes n join public.storage_resources r using(resource_key) where not n.deleted),'[]'::jsonb)||coalesce((select jsonb_agg(to_jsonb(r)) from synthetic r),'[]'::jsonb),
      'wallets',coalesce((select jsonb_agg(to_jsonb(w)) from public.wallet_accounts w where student_number in(select student_number from wallet_students)),'[]'::jsonb),
      'history',coalesce((select jsonb_agg(jsonb_build_object('resource_key',h.resource_key,'student_number',h.student_number,
        'entry_id',h.entry_id,'sort_order',h.sort_order,'value',h.value))
        from (select distinct student_number from wallet_students) hs
        cross join lateral (
          select l.* from public.wallet_ledger l where l.student_number=hs.student_number and l.created_at>=since offset 0
        ) h),'[]'::jsonb),
      'deletedKeys',coalesce((select jsonb_agg(resource_key order by resource_key) from nodes where deleted),'[]'::jsonb),
      'revisions',coalesce((select jsonb_object_agg(key,revision) from versions),'{}'::jsonb),
      'orderingBounds',coalesce((select jsonb_object_agg(key,jsonb_build_object('minimum',minimum,'maximum',maximum)) from bounds),'{}'::jsonb),
      'updated_at',public.storage_load_updated_at()
    ) into snapshot;
  end if;
  return jsonb_build_object('manifest',manifest,'snapshot',snapshot,'complete',p_known is null,'historySince',since);
end;
$fn$;

commit;
