create table if not exists public.app_settings (
  id text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings
  drop constraint if exists app_settings_value_size_check;
alter table public.app_settings
  add constraint app_settings_value_size_check
  check (octet_length(value::text) <= 1048576) not valid;

alter table public.app_settings enable row level security;

drop policy if exists "Allow shared settings read" on public.app_settings;
create policy "Allow shared settings read"
on public.app_settings
for select
using (id = 'school-timer-main');

drop policy if exists "Allow shared settings write" on public.app_settings;
create policy "Allow shared settings write"
on public.app_settings
for insert
with check (id = 'school-timer-main');

drop policy if exists "Allow shared settings update" on public.app_settings;
create policy "Allow shared settings update"
on public.app_settings
for update
using (id = 'school-timer-main')
with check (id = 'school-timer-main');

create table if not exists public.announcement_notes (
  date_key text primary key,
  date_text text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.announcement_notes
  drop constraint if exists announcement_notes_date_key_check;
alter table public.announcement_notes
  add constraint announcement_notes_date_key_check
  check (date_key ~ '^\d{4}-\d{2}-\d{2}$') not valid;
alter table public.announcement_notes
  drop constraint if exists announcement_notes_date_text_size_check;
alter table public.announcement_notes
  add constraint announcement_notes_date_text_size_check
  check (char_length(date_text) <= 100) not valid;
alter table public.announcement_notes
  drop constraint if exists announcement_notes_note_size_check;
alter table public.announcement_notes
  add constraint announcement_notes_note_size_check
  check (char_length(note) <= 10000) not valid;

alter table public.announcement_notes enable row level security;

drop policy if exists "Allow announcement notes read" on public.announcement_notes;
create policy "Allow announcement notes read"
on public.announcement_notes
for select
using (true);

drop policy if exists "Allow announcement notes write" on public.announcement_notes;
create policy "Allow announcement notes write"
on public.announcement_notes
for insert
with check (true);

drop policy if exists "Allow announcement notes update" on public.announcement_notes;
create policy "Allow announcement notes update"
on public.announcement_notes
for update
using (true)
with check (true);

create table if not exists public.weekly_mission_rewards (
  student_number smallint not null check (student_number between 1 and 23),
  week_key text not null check (week_key ~ '^\d{4}-\d{2}$' or week_key ~ '^\d{4}-\d{2}-\d{2}$'),
  mission_type text not null default 'personal_question' check (mission_type in ('personal_question', 'classword_word_entry', 'classword_quiz_correct')),
  reward_amount integer not null default 5 check (reward_amount between 1 and 15),
  source_event_id text not null,
  completed_at timestamptz not null default now(),
  primary key (student_number, week_key, mission_type)
);

alter table public.weekly_mission_rewards enable row level security;
revoke all on table public.weekly_mission_rewards from public, anon, authenticated;

alter table public.weekly_mission_rewards
  drop constraint if exists weekly_mission_rewards_week_key_check;
alter table public.weekly_mission_rewards
  add constraint weekly_mission_rewards_week_key_check
  check (week_key ~ '^\d{4}-\d{2}$' or week_key ~ '^\d{4}-\d{2}-\d{2}$') not valid;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'weekly_mission_rewards'
      and column_name = 'source_question_id'
  ) and not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'weekly_mission_rewards'
      and column_name = 'source_event_id'
  ) then
    alter table public.weekly_mission_rewards rename column source_question_id to source_event_id;
  end if;
end;
$$;

alter table public.weekly_mission_rewards
  drop constraint if exists weekly_mission_rewards_mission_type_check;
alter table public.weekly_mission_rewards
  add constraint weekly_mission_rewards_mission_type_check
  check (mission_type in ('personal_question', 'classword_word_entry', 'classword_quiz_correct'));
alter table public.weekly_mission_rewards
  drop constraint if exists weekly_mission_rewards_reward_amount_check;
alter table public.weekly_mission_rewards
  add constraint weekly_mission_rewards_reward_amount_check
  check (reward_amount between 1 and 15);

create or replace function public.claim_weekly_mission_reward(
  p_student_number integer,
  p_week_key text,
  p_mission_type text,
  p_source_event_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_awarded boolean := false;
  v_inserted_count integer := 0;
  v_completed boolean := false;
  v_value jsonb;
  v_student_key text := p_student_number::text;
  v_before integer := 100;
  v_after integer := 100;
  v_created_at timestamptz := now();
  v_history jsonb;
  v_reward_amount integer;
begin
  if p_student_number is null or p_student_number < 1 or p_student_number > 23 then
    raise exception 'INVALID_STUDENT_NUMBER';
  end if;
  if p_week_key is null or (
    p_mission_type = 'personal_question' and p_week_key !~ '^\d{4}-\d{2}$'
  ) or (
    p_mission_type in ('classword_word_entry', 'classword_quiz_correct')
    and p_week_key !~ '^\d{4}-\d{2}-\d{2}$'
  ) then
    raise exception 'INVALID_WEEK_KEY';
  end if;
  if p_mission_type is null or p_mission_type not in ('personal_question', 'classword_word_entry', 'classword_quiz_correct') then
    raise exception 'INVALID_MISSION_TYPE';
  end if;
  if p_source_event_id is not null and length(p_source_event_id) > 200 then
    raise exception 'INVALID_SOURCE_EVENT_ID';
  end if;
  v_reward_amount := case
    when p_mission_type = 'personal_question' then 15
    when p_mission_type = 'classword_quiz_correct' then floor(random() * 10)::integer + 1
    else 5
  end;

  select exists (
    select 1
    from public.weekly_mission_rewards as rewards
    where rewards.student_number = p_student_number
      and rewards.week_key = p_week_key
      and rewards.mission_type = p_mission_type
  ) into v_completed;

  if v_completed then
    select rewards.reward_amount
    into v_reward_amount
    from public.weekly_mission_rewards as rewards
    where rewards.student_number = p_student_number
      and rewards.week_key = p_week_key
      and rewards.mission_type = p_mission_type;
  end if;

  if p_source_event_id is null or btrim(p_source_event_id) = '' or v_completed then
    select value
    into v_value
    from public.app_settings
    where id = 'school-timer-main';

    v_value := coalesce(v_value, '{}'::jsonb);
    if (v_value -> 'currencyBalances' ->> v_student_key) ~ '^\d+$' then
      v_before := least(999999, greatest(0, (v_value -> 'currencyBalances' ->> v_student_key)::integer));
    end if;

    return jsonb_build_object(
      'missionType', p_mission_type,
      'weekKey', p_week_key,
      'completed', v_completed,
      'awarded', false,
      'rewardAmount', v_reward_amount,
      'balance', v_before
    );
  end if;

  select value
  into v_value
  from public.app_settings
  where id = 'school-timer-main'
  for update;

  if not found then
    insert into public.app_settings (id, value)
    values ('school-timer-main', '{}'::jsonb)
    on conflict (id) do nothing;

    select value
    into v_value
    from public.app_settings
    where id = 'school-timer-main'
    for update;
  end if;

  v_value := coalesce(v_value, '{}'::jsonb);
  if jsonb_typeof(v_value -> 'currencyBalances') is distinct from 'object' then
    v_value := jsonb_set(v_value, '{currencyBalances}', '{}'::jsonb, true);
  end if;
  if jsonb_typeof(v_value -> 'currencyHistory') is distinct from 'object' then
    v_value := jsonb_set(v_value, '{currencyHistory}', '{}'::jsonb, true);
  end if;

  if (v_value -> 'currencyBalances' ->> v_student_key) ~ '^\d+$' then
    v_before := least(999999, greatest(0, (v_value -> 'currencyBalances' ->> v_student_key)::integer));
  end if;
  v_after := v_before;

  if
    p_source_event_id is not null and
    btrim(p_source_event_id) <> '' and
    v_before <= 999999 - v_reward_amount
  then
    insert into public.weekly_mission_rewards (
      student_number,
      week_key,
      mission_type,
      reward_amount,
      source_event_id
    )
    values (
      p_student_number,
      p_week_key,
      p_mission_type,
      v_reward_amount,
      p_source_event_id
    )
    on conflict (student_number, week_key, mission_type) do nothing;
    get diagnostics v_inserted_count = row_count;
    v_awarded := v_inserted_count = 1;
  end if;

  select exists (
    select 1
    from public.weekly_mission_rewards as rewards
    where rewards.student_number = p_student_number
      and rewards.week_key = p_week_key
      and rewards.mission_type = p_mission_type
  ) into v_completed;

  if v_completed then
    select rewards.reward_amount
    into v_reward_amount
    from public.weekly_mission_rewards as rewards
    where rewards.student_number = p_student_number
      and rewards.week_key = p_week_key
      and rewards.mission_type = p_mission_type;
  end if;

  if v_awarded then
    v_after := v_before + v_reward_amount;
    v_value := jsonb_set(
      v_value,
      array['currencyBalances', v_student_key],
      to_jsonb(v_after),
      true
    );

    v_history := jsonb_build_array(jsonb_build_object(
      'id', case
        when p_mission_type = 'personal_question'
          then concat('weekly-mission-', p_student_number, '-', p_week_key)
        else concat('weekly-mission-', p_mission_type, '-', p_student_number, '-', p_week_key)
      end,
      'studentNumber', p_student_number,
      'delta', v_after - v_before,
      'before', v_before,
      'after', v_after,
      'reason', 'weekly_mission',
      'createdAt', v_created_at
    )) || case
      when jsonb_typeof(v_value -> 'currencyHistory' -> v_student_key) = 'array'
        then v_value -> 'currencyHistory' -> v_student_key
      else '[]'::jsonb
    end;

    v_value := jsonb_set(
      v_value,
      array['currencyHistory', v_student_key],
      v_history,
      true
    );

    update public.app_settings
    set value = v_value,
        updated_at = v_created_at
    where id = 'school-timer-main';
  end if;

  return jsonb_build_object(
    'missionType', p_mission_type,
    'weekKey', p_week_key,
    'completed', v_completed,
    'awarded', v_awarded,
    'rewardAmount', v_reward_amount,
    'balance', v_after
  );
end;
$$;

create or replace function public.claim_personal_question_weekly_reward(
  p_student_number integer,
  p_week_key text,
  p_source_question_id text default null
)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select public.claim_weekly_mission_reward(
    p_student_number,
    p_week_key,
    'personal_question',
    p_source_question_id
  );
$$;

revoke all on function public.claim_weekly_mission_reward(integer, text, text, text) from public;
revoke all on function public.claim_weekly_mission_reward(integer, text, text, text) from anon;
revoke all on function public.claim_weekly_mission_reward(integer, text, text, text) from authenticated;
grant execute on function public.claim_weekly_mission_reward(integer, text, text, text) to service_role;

revoke all on function public.claim_personal_question_weekly_reward(integer, text, text) from public;
revoke all on function public.claim_personal_question_weekly_reward(integer, text, text) from anon;
revoke all on function public.claim_personal_question_weekly_reward(integer, text, text) from authenticated;
grant execute on function public.claim_personal_question_weekly_reward(integer, text, text) to service_role;

create table if not exists public.class_donation_requests (
  request_id text primary key,
  result jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.class_donation_requests enable row level security;
revoke all on table public.class_donation_requests from public;
revoke all on table public.class_donation_requests from anon;
revoke all on table public.class_donation_requests from authenticated;

create or replace function public.donate_to_class_goal(
  p_student_number integer,
  p_amount integer,
  p_request_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_value jsonb;
  v_student_key text := p_student_number::text;
  v_donation jsonb;
  v_balance integer := 100;
  v_reserved integer := 0;
  v_pending integer := 0;
  v_target integer := 0;
  v_total integer := 0;
  v_created_at timestamptz := now();
  v_donation_history jsonb;
  v_currency_history jsonb;
  v_result jsonb;
begin
  if p_student_number is null or p_student_number < 1 or p_student_number > 23 then
    raise exception 'INVALID_STUDENT_NUMBER';
  end if;
  if p_amount is null or p_amount < 1 or p_amount > 999999 then
    raise exception 'INVALID_DONATION_AMOUNT';
  end if;
  if p_request_id is null or btrim(p_request_id) = '' or length(p_request_id) > 100 then
    raise exception 'INVALID_DONATION_REQUEST_ID';
  end if;

  select value into v_value
  from public.app_settings
  where id = 'school-timer-main'
  for update;

  if not found then
    raise exception 'SHARED_SETTINGS_NOT_FOUND';
  end if;

  select result into v_result
  from public.class_donation_requests
  where request_id = p_request_id;
  if found then return v_result; end if;

  v_value := coalesce(v_value, '{}'::jsonb);
  v_donation := case
    when jsonb_typeof(v_value -> 'classDonation') = 'object' then v_value -> 'classDonation'
    else '{}'::jsonb
  end;
  if coalesce((v_donation ->> 'enabled')::boolean, false) is not true then
    raise exception 'CLASS_DONATION_DISABLED';
  end if;

  v_target := greatest(1, least(999999, coalesce((v_donation ->> 'targetAmount')::integer, 500)));
  v_total := greatest(0, least(v_target, coalesce((v_donation ->> 'totalAmount')::integer, 0)));
  v_donation_history := case
    when jsonb_typeof(v_donation -> 'history') = 'array' then v_donation -> 'history'
    else '[]'::jsonb
  end;

  if v_total >= v_target then
    raise exception 'CLASS_DONATION_COMPLETED';
  end if;
  if p_amount > v_target - v_total then
    raise exception 'CLASS_DONATION_EXCEEDS_REMAINING';
  end if;

  if (v_value -> 'currencyBalances' ->> v_student_key) ~ '^\d+$' then
    v_balance := greatest(0, least(999999, (v_value -> 'currencyBalances' ->> v_student_key)::integer));
  end if;

  select coalesce(sum((bid.value ->> 'amount')::integer), 0)
  into v_reserved
  from jsonb_each(case
    when jsonb_typeof(v_value -> 'auctionBids') = 'object' then v_value -> 'auctionBids'
    else '{}'::jsonb
  end) bid
  where (bid.value ->> 'bidder')::integer = p_student_number
    and not (
      jsonb_typeof(v_value -> 'auctionAwards') = 'object' and
      v_value -> 'auctionAwards' ? bid.key and
      v_value -> 'auctionAwards' -> bid.key <> 'null'::jsonb
    );

  select coalesce(sum(case when item ->> 'amount' ~ '^\d+$' then (item ->> 'amount')::integer else 0 end), 0)
  into v_pending
  from jsonb_array_elements(case
    when jsonb_typeof(v_value -> 'studentEconomy' -> v_student_key -> 'pendingDeductions') = 'array'
      then v_value -> 'studentEconomy' -> v_student_key -> 'pendingDeductions'
    else '[]'::jsonb
  end) item;

  if p_amount > greatest(0, v_balance - v_reserved - v_pending) then
    raise exception 'INSUFFICIENT_AVAILABLE_CURRENCY';
  end if;

  v_donation_history := jsonb_build_array(jsonb_build_object(
    'id', p_request_id,
    'studentNumber', p_student_number,
    'amount', p_amount,
    'createdAt', v_created_at
  )) || v_donation_history;
  select coalesce(jsonb_agg(entry.value order by entry.ordinality), '[]'::jsonb)
  into v_donation_history
  from jsonb_array_elements(v_donation_history) with ordinality entry(value, ordinality)
  where entry.ordinality <= 500;

  v_donation := jsonb_set(v_donation, '{totalAmount}', to_jsonb(v_total + p_amount), true);
  v_donation := jsonb_set(v_donation, '{history}', v_donation_history, true);
  v_value := jsonb_set(v_value, '{classDonation}', v_donation, true);
  v_value := jsonb_set(v_value, array['currencyBalances', v_student_key], to_jsonb(v_balance - p_amount), true);

  if jsonb_typeof(v_value -> 'currencyHistory') is distinct from 'object' then
    v_value := jsonb_set(v_value, '{currencyHistory}', '{}'::jsonb, true);
  end if;
  v_currency_history := jsonb_build_array(jsonb_build_object(
    'id', concat('class-donation-', p_request_id),
    'studentNumber', p_student_number,
    'delta', -p_amount,
    'before', v_balance,
    'after', v_balance - p_amount,
    'reason', 'class_donation',
    'createdAt', v_created_at
  )) || case
    when jsonb_typeof(v_value -> 'currencyHistory' -> v_student_key) = 'array'
      then v_value -> 'currencyHistory' -> v_student_key
    else '[]'::jsonb
  end;
  v_value := jsonb_set(v_value, array['currencyHistory', v_student_key], v_currency_history, true);

  update public.app_settings
  set value = v_value, updated_at = v_created_at
  where id = 'school-timer-main';

  v_result := jsonb_build_object(
    'donatedAmount', p_amount,
    'balance', v_balance - p_amount,
    'totalAmount', v_total + p_amount,
    'targetAmount', v_target,
    'completed', v_total + p_amount >= v_target
  );
  insert into public.class_donation_requests (request_id, result, created_at)
  values (p_request_id, v_result, v_created_at);
  return v_result;
end;
$$;

revoke all on function public.donate_to_class_goal(integer, integer, text) from public;
revoke all on function public.donate_to_class_goal(integer, integer, text) from anon;
revoke all on function public.donate_to_class_goal(integer, integer, text) from authenticated;
grant execute on function public.donate_to_class_goal(integer, integer, text) to service_role;

revoke all on table public.app_settings from public, anon, authenticated;
grant select, insert, update on table public.app_settings to service_role;

revoke all on table public.announcement_notes from public, anon, authenticated;
grant select, insert, update on table public.announcement_notes to service_role;

create table if not exists public.today_friend_settings (
  id text primary key default 'main' check (id = 'main'),
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint today_friend_settings_state_size_check
    check (octet_length(state::text) <= 1048576)
);

alter table public.today_friend_settings enable row level security;
revoke all on table public.today_friend_settings from public, anon, authenticated;
grant select, insert, update on table public.today_friend_settings to service_role;

create table if not exists public.today_friend_submissions (
  id text primary key check (char_length(id) between 1 and 200),
  submission_date date not null,
  student_number smallint not null check (student_number between 1 and 23),
  partner_number smallint not null check (partner_number between 1 and 23),
  genre text not null check (genre in ('interview', 'commonality', 'recommendation', 'compliment', 'emotion')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'revision_requested', 'approved')),
  revision integer not null default 0 check (revision >= 0),
  teacher_feedback text check (teacher_feedback is null or char_length(teacher_feedback) <= 1000),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reward_status text not null default 'pending' check (reward_status in ('pending', 'paid')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (submission_date, student_number),
  constraint today_friend_submissions_distinct_students_check check (student_number <> partner_number),
  constraint today_friend_submissions_payload_size_check check (octet_length(payload::text) <= 50000)
);

create index if not exists today_friend_submissions_date_status_idx
on public.today_friend_submissions (submission_date, status);

alter table public.today_friend_submissions enable row level security;
revoke all on table public.today_friend_submissions from public, anon, authenticated;
grant select, insert, update on table public.today_friend_submissions to service_role;

create table if not exists public.today_friend_rewards (
  submission_id text primary key references public.today_friend_submissions(id) on delete restrict,
  student_number smallint not null check (student_number between 1 and 23),
  reward_amount integer not null default 15 check (reward_amount = 15),
  awarded_at timestamptz not null default now()
);

alter table public.today_friend_rewards enable row level security;
revoke all on table public.today_friend_rewards from public, anon, authenticated;
grant select, insert on table public.today_friend_rewards to service_role;

create or replace function public.approve_today_friend_submission(
  p_submission_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_number integer;
  v_status text;
  v_value jsonb;
  v_student_key text;
  v_before integer := 100;
  v_after integer := 100;
  v_reward_amount integer := 15;
  v_inserted_count integer := 0;
  v_awarded boolean := false;
  v_created_at timestamptz := now();
  v_history jsonb;
begin
  if p_submission_id is null or btrim(p_submission_id) = '' or char_length(p_submission_id) > 200 then
    raise exception 'INVALID_SUBMISSION_ID';
  end if;

  select submission.student_number, submission.status
  into v_student_number, v_status
  from public.today_friend_submissions as submission
  where submission.id = p_submission_id
  for update;

  if not found then
    raise exception 'SUBMISSION_NOT_FOUND';
  end if;
  if v_status not in ('submitted', 'approved') then
    raise exception 'SUBMISSION_NOT_REVIEWABLE';
  end if;

  v_student_key := v_student_number::text;
  select value
  into v_value
  from public.app_settings
  where id = 'school-timer-main'
  for update;

  if not found then
    insert into public.app_settings (id, value)
    values ('school-timer-main', '{}'::jsonb)
    on conflict (id) do nothing;

    select value
    into v_value
    from public.app_settings
    where id = 'school-timer-main'
    for update;
  end if;

  v_value := coalesce(v_value, '{}'::jsonb);
  if jsonb_typeof(v_value -> 'currencyBalances') is distinct from 'object' then
    v_value := jsonb_set(v_value, '{currencyBalances}', '{}'::jsonb, true);
  end if;
  if jsonb_typeof(v_value -> 'currencyHistory') is distinct from 'object' then
    v_value := jsonb_set(v_value, '{currencyHistory}', '{}'::jsonb, true);
  end if;
  if (v_value -> 'currencyBalances' ->> v_student_key) ~ '^\d+$' then
    v_before := least(999999, greatest(0, (v_value -> 'currencyBalances' ->> v_student_key)::integer));
  end if;
  v_after := v_before;

  if v_status = 'submitted' then
    if v_before > 999999 - v_reward_amount then
      raise exception 'CURRENCY_BALANCE_LIMIT_EXCEEDED';
    end if;

    insert into public.today_friend_rewards (submission_id, student_number, reward_amount, awarded_at)
    values (p_submission_id, v_student_number, v_reward_amount, v_created_at)
    on conflict (submission_id) do nothing;
    get diagnostics v_inserted_count = row_count;
    v_awarded := v_inserted_count = 1;
  end if;

  if v_awarded then
    v_after := v_before + v_reward_amount;
    v_value := jsonb_set(
      v_value,
      array['currencyBalances', v_student_key],
      to_jsonb(v_after),
      true
    );
    v_history := jsonb_build_array(jsonb_build_object(
      'id', concat('today-friend-reward-', p_submission_id),
      'studentNumber', v_student_number,
      'delta', v_reward_amount,
      'before', v_before,
      'after', v_after,
      'reason', 'weekly_mission',
      'createdAt', v_created_at
    )) || case
      when jsonb_typeof(v_value -> 'currencyHistory' -> v_student_key) = 'array'
        then v_value -> 'currencyHistory' -> v_student_key
      else '[]'::jsonb
    end;
    v_value := jsonb_set(v_value, array['currencyHistory', v_student_key], v_history, true);

    update public.app_settings
    set value = v_value, updated_at = v_created_at
    where id = 'school-timer-main';
  end if;

  update public.today_friend_submissions
  set status = 'approved',
      reviewed_at = coalesce(reviewed_at, v_created_at),
      reward_status = 'paid',
      updated_at = v_created_at
  where id = p_submission_id;

  return jsonb_build_object(
    'submissionId', p_submission_id,
    'awarded', v_awarded,
    'rewardAmount', v_reward_amount,
    'balance', v_after
  );
end;
$$;

revoke all on function public.approve_today_friend_submission(text) from public;
revoke all on function public.approve_today_friend_submission(text) from anon;
revoke all on function public.approve_today_friend_submission(text) from authenticated;
grant execute on function public.approve_today_friend_submission(text) to service_role;
