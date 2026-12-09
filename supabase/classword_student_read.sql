begin;
set local lock_timeout='2s';
set local statement_timeout='8s';

-- One read for the student classword screen (2026-12-09 classroom stalls).
-- Each student refresh used to send four to six PostgREST reads (round, entries, teacher quiz, completions,
-- reward, ledger) through two API calls. The stalls began when classword started each morning, with about 170
-- classword reads a minute. This returns the same rows in one call; the server keeps every rule.
-- Read only. Roll back with classword_student_read_rollback.sql.

create or replace function public.classword_student_read(p_date date,p_student integer)
returns jsonb language sql stable security definer set search_path=pg_catalog,public as $read$
  select jsonb_build_object(
    'rounds',coalesce((select jsonb_agg(jsonb_build_object('round_date',r.round_date,'topic',r.topic))
      from public.classword_rounds r where r.round_date=p_date),'[]'::jsonb),
    'entries',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'round_date',e.round_date,'initial',e.initial,'word',e.word,
        'student_number',e.student_number,'created_at',e.created_at,'updated_at',e.updated_at) order by e.created_at)
      from public.classword_entries e where e.round_date=p_date),'[]'::jsonb),
    'quizzes',coalesce((select jsonb_agg(jsonb_build_object('question_id',q.question_id,'initial_hint',q.initial_hint,'meaning',q.meaning,
        'answer',q.answer,'written_prefix',q.written_prefix,'written_suffix',q.written_suffix,'spoken_prefix',q.spoken_prefix,'spoken_suffix',q.spoken_suffix))
      from public.classword_quizzes q where q.quiz_date=p_date),'[]'::jsonb),
    'completions',coalesce((select jsonb_agg(jsonb_build_object('quiz_date',c.quiz_date,'question_id',c.question_id,
        'student_number',c.student_number,'completed_at',c.completed_at) order by c.student_number)
      from public.classword_quiz_completions c where c.quiz_date=p_date),'[]'::jsonb),
    'rewards',coalesce((select jsonb_agg(jsonb_build_object('reward_amount',w.reward_amount))
      from public.weekly_mission_rewards w where w.student_number=p_student and w.week_key=to_char(p_date,'YYYY-MM-DD')
        and w.mission_type='classword_quiz_correct'),'[]'::jsonb),
    'ledger',coalesce((select jsonb_agg(jsonb_build_object('delta',l.delta,'reason',l.reason,'balance_before',l.balance_before,'balance_after',l.balance_after))
      from (select * from public.wallet_ledger l where l.student_number=p_student
        and l.entry_id='weekly-mission-classword_quiz_correct-'||p_student||'-'||to_char(p_date,'YYYY-MM-DD') limit 2) l),'[]'::jsonb)
  )
$read$;

revoke all on function public.classword_student_read(date,integer) from public,anon,authenticated;
grant execute on function public.classword_student_read(date,integer) to service_role;

notify pgrst, 'reload schema';
commit;
