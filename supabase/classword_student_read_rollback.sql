begin;
set local lock_timeout='2s';
set local statement_timeout='8s';

-- Rollback of classword_student_read.sql. The server falls back to the separate reads when the function is missing.
drop function if exists public.classword_student_read(date,integer);

notify pgrst, 'reload schema';
commit;
