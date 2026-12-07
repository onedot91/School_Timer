begin;
set local lock_timeout='2s';
set local statement_timeout='8s';

-- Rollback of storage_recent_history_reads.sql: change reads build the full ledger again and filter it.
do $patch$
declare
  callers constant text[][] := array[
    array['public.storage_load_scope_changes(jsonb,jsonb)','3853ce5e5c8b18362d5528121c15223b'],
    array['public.storage_load_teacher_changes_v2(jsonb)','b98fe8b08caaa885da7df5699af23468']
  ];
  window_pattern constant text := E'\n( *)snapshot:=public\\.storage_load_scope_recent_history\\((p_scope|selected_scope),since\\);';
  read_call constant text := E'\n\\1snapshot:=public.storage_load_scope(\\2);\n\\1snapshot:=jsonb_set(snapshot,''{history}'',public.storage_recent_history_rows(snapshot->''history'',since));';
  spec text[]; body text; definition text; target text;
begin
  foreach spec slice 1 in array callers loop
    select prosrc,pg_get_functiondef(oid) into body,definition from pg_proc where oid=to_regprocedure(spec[1]);
    if body is null then raise exception 'STORAGE_RECENT_HISTORY_ROLLBACK_MISMATCH: %',spec[1]; end if;
    target:=regexp_replace(body,window_pattern,read_call,'g');
    if md5(target)<>spec[2] then raise exception 'STORAGE_RECENT_HISTORY_ROLLBACK_MISMATCH: %',spec[1]; end if;
    if body<>target then execute replace(definition,body,target); end if;
  end loop;
end;
$patch$;

drop function if exists public.storage_load_scope_recent_history(jsonb,timestamptz);
drop index if exists public.wallet_ledger_student_created;

notify pgrst, 'reload schema';
commit;
