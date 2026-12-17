-- Teacher loan history (/api/student-economy?history=loans) filters student-economy receipts by loan fields.
-- Without this index the filter detoasts every large economy receipt (12-16 s on the Free plan), beyond the 8 s read timeout.
-- The predicate must stay identical to loadTeacherLoanReport's PostgREST filter in src/server/teacherLoanHistoryRepository.ts.
-- CONCURRENTLY keeps receipt writes open while the index builds; run outside a transaction.
set lock_timeout='2s';
set statement_timeout='120s';
create index concurrently if not exists storage_receipts_loan_history
  on public.storage_receipts(committed_at desc, actor_key, request_id)
  where action = 'student-economy'
    and result->>'applied' = 'true'
    and (result->'loanTransaction' is not null
      or result->>'message' like '%고마를 빌렸습니다%'
      or result->>'message' like '%고마를 갚았습니다%');
