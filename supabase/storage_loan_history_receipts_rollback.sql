-- Restore only after deploying a server that reads storage_receipts through PostgREST again.
begin;
set local lock_timeout='2s';
drop function if exists public.storage_load_loan_receipts(timestamptz, integer, integer);
commit;
