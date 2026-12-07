begin;
set local lock_timeout='2s';
set local statement_timeout='8s';

-- Change reads build only the recent coin history (2026-12-07 classroom stalls).
-- storage_load_scope turns every ledger row of each history student into JSON (about 450 KB a student in
-- production), and the student/teacher change reads then kept only the last 14 days (about 17% of rows) by
-- unpacking that JSON again, which also spilled to temporary files. Those reads now ask SQL for the window
-- and the five fields they send. The responses carry the same rows; history rows may come in another order,
-- which the browser already sorts by sort_order.
-- storage_load_scope itself stays as it is: commands still read their student's full ledger.
-- When storage_load_scope changes, apply the same change to storage_load_scope_recent_history.

create index if not exists wallet_ledger_student_created on public.wallet_ledger(student_number,created_at);

do $patch$
declare
  base_md5 constant text := '8989e478b4e372f8d47aedeac36ec4f7';
  full_history constant text := 'where l.student_number=hs.student_number offset 0';
  recent_history constant text := 'where l.student_number=hs.student_number and l.created_at>=p_history_since offset 0';
  full_rows constant text := '''history'',coalesce((select jsonb_agg(to_jsonb(h))';
  recent_rows constant text := '''history'',coalesce((select jsonb_agg(jsonb_build_object(''resource_key'',h.resource_key,''student_number'',h.student_number,
      ''entry_id'',h.entry_id,''sort_order'',h.sort_order,''value'',h.value))';
  callers constant text[][] := array[
    array['public.storage_load_scope_changes(jsonb,jsonb)','3853ce5e5c8b18362d5528121c15223b','2'],
    array['public.storage_load_teacher_changes_v2(jsonb)','b98fe8b08caaa885da7df5699af23468','1']
  ];
  -- The window function already returns the five history fields the reads send, so each read and the
  -- statement that filtered its history become one call. The indentation of each site is kept.
  read_pattern constant text := E'\n( *)snapshot:=public\\.storage_load_scope\\((p_scope|selected_scope)\\);\n\\1snapshot:=jsonb_set\\(snapshot,''\\{history\\}'',public\\.storage_recent_history_rows\\(snapshot->''history'',since\\)\\);';
  window_call constant text := E'\n\\1snapshot:=public.storage_load_scope_recent_history(\\2,since);';
  spec text[]; base text; body text; definition text; target text; found integer;
begin
  select prosrc into base from pg_proc where oid=to_regprocedure('public.storage_load_scope(jsonb)');
  if base is null or md5(base)<>base_md5
    or (length(base)-length(replace(base,full_history,'')))/length(full_history)<>1
    or (length(base)-length(replace(base,full_rows,'')))/length(full_rows)<>1 then
    raise exception 'STORAGE_RECENT_HISTORY_VERSION_MISMATCH: public.storage_load_scope(jsonb)';
  end if;
  execute format($create$create or replace function public.storage_load_scope_recent_history(p_scope jsonb,p_history_since timestamptz)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public set jit=off as %L$create$,
    replace(replace(base,full_history,recent_history),full_rows,recent_rows));

  foreach spec slice 1 in array callers loop
    select prosrc,pg_get_functiondef(oid) into body,definition from pg_proc where oid=to_regprocedure(spec[1]);
    if body is null then raise exception 'STORAGE_RECENT_HISTORY_VERSION_MISMATCH: %',spec[1]; end if;
    found:=(length(body)-length(replace(body,'storage_load_scope_recent_history(','')))/length('storage_load_scope_recent_history(');
    if found=spec[3]::integer and position('public.storage_load_scope(' in body)=0
      and position('storage_recent_history_rows' in body)=0 then continue; end if;
    if md5(body)<>spec[2] then raise exception 'STORAGE_RECENT_HISTORY_VERSION_MISMATCH: %',spec[1]; end if;
    target:=regexp_replace(body,read_pattern,window_call,'g');
    found:=(length(target)-length(replace(target,'storage_load_scope_recent_history(','')))/length('storage_load_scope_recent_history(');
    if found<>spec[3]::integer or position('public.storage_load_scope(' in target)>0
      or position('storage_recent_history_rows' in target)>0 then
      raise exception 'STORAGE_RECENT_HISTORY_PATCH_MISMATCH: %',spec[1];
    end if;
    execute replace(definition,body,target);
  end loop;
end;
$patch$;

-- Internal: only the security-definer change reads call it.
revoke all on function public.storage_load_scope_recent_history(jsonb,timestamptz) from public,anon,authenticated,service_role;

notify pgrst, 'reload schema';
commit;
