-- Teacher loan history reads loan receipts through this RPC instead of a PostgREST filter.
-- PostgREST sends filter values as bind parameters, and generic plans cannot prove the
-- storage_receipts_loan_history partial-index predicate (supabase/storage_loan_history_index.sql),
-- so the REST filter scanned and detoasted every economy receipt until the 8 s statement timeout.
-- The constants below must stay identical to that index predicate.
begin;
set local lock_timeout='2s';
set local statement_timeout='8s';

create or replace function public.storage_load_loan_receipts(p_before timestamptz, p_limit integer, p_offset integer)
returns jsonb language sql stable set search_path=pg_catalog,public as $fn$
  select coalesce(jsonb_agg(jsonb_build_object(
      'actor_key', r.actor_key, 'request_id', r.request_id, 'committed_at', r.committed_at,
      'applied', r.result->'applied', 'message', r.result->>'message', 'loan_transaction', r.result->'loanTransaction',
      'loan', r.result->'studentEconomy'->'loan', 'principal', r.result->'studentEconomy'->'loanPrincipal',
      'due_date', r.result->'studentEconomy'->>'loanDueDate')
    order by r.committed_at desc, r.actor_key, r.request_id), '[]'::jsonb)
  from (
    select actor_key, request_id, committed_at, result from public.storage_receipts
    where action = 'student-economy'
      and result->>'applied' = 'true'
      and (result->'loanTransaction' is not null
        or result->>'message' like '%고마를 빌렸습니다%'
        or result->>'message' like '%고마를 갚았습니다%')
      and committed_at <= p_before
    order by committed_at desc, actor_key, request_id
    limit least(greatest(p_limit, 1), 500) offset greatest(p_offset, 0)
  ) r;
$fn$;

revoke all on function public.storage_load_loan_receipts(timestamptz, integer, integer) from public, anon, authenticated;
grant execute on function public.storage_load_loan_receipts(timestamptz, integer, integer) to service_role;

commit;
