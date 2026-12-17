-- Limit location data to the learner's regional selection even for older clients.
create or replace function public.strip_student_coordinates() returns trigger
language plpgsql set search_path='' as $$
begin
  new.location_latitude := null;
  new.location_longitude := null;
  return new;
end;
$$;
revoke all on function public.strip_student_coordinates() from public, anon, authenticated;
drop trigger if exists strip_coordinates on public.student_profiles;
create trigger strip_coordinates before insert or update on public.student_profiles
for each row execute function public.strip_student_coordinates();
update public.student_profiles set location_latitude=null, location_longitude=null
where location_latitude is not null or location_longitude is not null;
revoke truncate, references, trigger on public.student_profiles from anon, authenticated, public;

-- Preserve the response shape for older devices. Only the caller sees their own ID.
-- Include the topic totals already displayed by the client.
drop function if exists public.list_level_leaderboard();
CREATE OR REPLACE FUNCTION public.list_level_leaderboard()
 RETURNS TABLE(user_id uuid, name text, country text, region text, city text, location_verified boolean, level text, class_level text, series text, education_system text, papers_read integer, papers_completed integer, study_days integer, useful_checkpoints integer, score integer, questions_started integer, questions_passed integer, questions_failed integer, pass_rate integer, total_duration_seconds integer, average_duration_seconds integer, trust_level text, topics_understood integer, topics_review integer)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
with session_totals as (
  select
    sessions.user_id,
    count(distinct sessions.document_id)::integer as papers_read,
    count(distinct sessions.document_id) filter (where sessions.completed)::integer as papers_completed,
    coalesce(sum(sessions.duration_seconds), 0)::integer as total_duration_seconds,
    coalesce(avg(sessions.duration_seconds) filter (where sessions.duration_seconds > 0), 0)::integer as average_duration_seconds,
    count(distinct date(coalesce(sessions.ended_at, sessions.started_at, sessions.updated_at)))::integer as study_days
  from public.paper_study_sessions sessions
  group by sessions.user_id
),
checkpoint_totals as (
  select
    checkpoints.user_id,
    count(*) filter (where checkpoints.checkpoint_type in ('understood', 'review'))::integer as useful_checkpoints
  from public.paper_study_checkpoints checkpoints
  group by checkpoints.user_id
),
question_totals as (
  select
    progress.user_id,
    count(progress.id)::integer as questions_started,
    count(progress.id) filter (where progress.status = 'passed')::integer as questions_passed,
    count(progress.id) filter (where progress.status = 'failed')::integer as questions_failed
  from public.structural_question_progress progress
  group by progress.user_id
),
topic_totals as (
  select
    progress.user_id,
    count(progress.id) filter (where progress.status = 'understood')::integer as topics_understood,
    count(progress.id) filter (where progress.status = 'review')::integer as topics_review
  from public.topic_understanding_progress progress
  group by progress.user_id
),
learner_rows as (
  select
    profile.user_id,
    md5(profile.user_id::text || ':' || auth.uid()::text) as alias_key,
    profile.level,
    profile.class_level,
    profile.series,
    case
      when profile.education_system in ('gce', 'francophone') then profile.education_system
      when profile.class_level in ('troisieme','premiere','terminale') then 'francophone'
      else 'gce'
    end as education_system,
    coalesce(session_totals.papers_read, 0)::integer as papers_read,
    coalesce(session_totals.papers_completed, 0)::integer as papers_completed,
    coalesce(session_totals.study_days, 0)::integer as study_days,
    coalesce(checkpoint_totals.useful_checkpoints, 0)::integer as useful_checkpoints,
    coalesce(question_totals.questions_started, 0)::integer as questions_started,
    coalesce(question_totals.questions_passed, 0)::integer as questions_passed,
    coalesce(question_totals.questions_failed, 0)::integer as questions_failed,
    coalesce(topic_totals.topics_understood, 0)::integer as topics_understood,
    coalesce(topic_totals.topics_review, 0)::integer as topics_review,
    coalesce(session_totals.total_duration_seconds, 0)::integer as total_duration_seconds,
    coalesce(session_totals.average_duration_seconds, 0)::integer as average_duration_seconds
  from public.student_profiles profile
  left join session_totals on session_totals.user_id = profile.user_id
  left join checkpoint_totals on checkpoint_totals.user_id = profile.user_id
  left join question_totals on question_totals.user_id = profile.user_id
  left join topic_totals on topic_totals.user_id = profile.user_id
)
select
  case when learner_rows.user_id=auth.uid() then auth.uid() else learner_rows.alias_key::uuid end,
  'Learner ' || upper(left(learner_rows.alias_key,6)),
  ''::text, ''::text, ''::text, false,
  learner_rows.level,
  learner_rows.class_level,
  learner_rows.series,
  learner_rows.education_system,
  learner_rows.papers_read,
  learner_rows.papers_completed,
  learner_rows.study_days,
  learner_rows.useful_checkpoints,
  (
    learner_rows.questions_passed * 3 +
    learner_rows.topics_understood * 5 +
    learner_rows.questions_failed * 1 +
    learner_rows.topics_review * 2
  )::integer as score,
  learner_rows.questions_started,
  learner_rows.questions_passed,
  learner_rows.questions_failed,
  case
    when learner_rows.questions_started > 0
      then round((learner_rows.questions_passed::numeric / learner_rows.questions_started::numeric) * 100)::integer
    else 0
  end as pass_rate,
  learner_rows.total_duration_seconds,
  learner_rows.average_duration_seconds,
  'private'::text,
  learner_rows.topics_understood,
  learner_rows.topics_review
from learner_rows
where exists (
  select 1 from public.student_profiles viewer
  where viewer.user_id = auth.uid() and viewer.level = learner_rows.level
  and viewer.plan='premium' and (viewer.premium_until is null or viewer.premium_until > now())
)
order by
  (
    learner_rows.questions_passed * 3 +
    learner_rows.topics_understood * 5 +
    learner_rows.questions_failed * 1 +
    learner_rows.topics_review * 2
  ) desc,
  learner_rows.questions_passed desc,
  learner_rows.topics_understood desc,
  learner_rows.alias_key asc;
$function$
;
CREATE OR REPLACE FUNCTION public.delete_current_user(confirm_text text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'auth', 'public'
AS $function$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'not authenticated';
  end if;

  if confirm_text is distinct from 'delete' then
    raise exception 'delete confirmation did not match';
  end if;

  delete from auth.users
  where id = current_user_id;

  return true;
end;
$function$
;

-- Only authenticated sessions can use these learner APIs.
do $$
declare target regprocedure;
begin
  for target in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    where p.pronamespace='public'::regnamespace and p.proname in
      ('list_level_leaderboard','update_student_profile','list_allowed_course_documents',
       'list_allowed_course_documents_meta','delete_current_user')
  loop
    execute format('revoke execute on function %s from public, anon',target);
    execute format('grant execute on function %s to authenticated, service_role',target);
  end loop;
end;
$$;

-- Count attempts (including failed calls and retries) before any provider receives data.
create or replace function public.reserve_ai_attempt(p_provider text,p_daily integer,p_monthly integer)
returns text language plpgsql security definer set search_path='' as $$
declare month_start date := date_trunc('month',current_date)::date;
begin
  if p_provider is null or p_provider not in ('gemini','groq','cerebras','openrouter')
     or p_daily is null or p_monthly is null or p_daily < 0 or p_monthly < 0 then
    raise exception 'invalid quota configuration';
  end if;
  perform pg_advisory_xact_lock(5813461, 2);
  if (select coalesce(sum(request_count),0) from public.ai_provider_usage
      where usage_date >= month_start and usage_date <= current_date) >= p_monthly then
    return 'month';
  end if;
  if public.get_ai_usage(p_provider) >= p_daily then return 'day'; end if;
  perform public.increment_ai_usage(p_provider);
  return 'reserved';
end;
$$;
revoke execute on function public.reserve_ai_attempt(text,integer,integer), public.get_ai_usage(text),
  public.increment_ai_usage(text) from public,anon,authenticated;
grant execute on function public.reserve_ai_attempt(text,integer,integer), public.get_ai_usage(text),
  public.increment_ai_usage(text) to service_role;
