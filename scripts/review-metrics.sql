-- Run as the database owner. Aggregates only. Keep small cohorts internal.
-- "First session" here is a 30 minute proxy. Exclude test accounts in a
-- controlled internal report before using these numbers to make decisions.
with cohort as (
  select u.id, u.created_at as joined,
    exists (select 1 from public.structural_question_progress q
      where q.user_id=u.id and q.status in ('passed','failed')
        and q.completed_at >= u.created_at
        and q.completed_at < u.created_at + interval '30 minutes') early_mark,
    exists (select 1 from public.paper_study_sessions s
      where s.user_id=u.id and s.started_at >= u.created_at + interval '7 days'
        and s.started_at < u.created_at + interval '14 days') week_two,
    exists (select 1 from public.payment_transactions p
      where p.user_id=u.id and p.status='successful') paid
  from auth.users u
)
select count(*) as registered, count(*) filter (where early_mark) as early_mark,
  count(*) filter(where joined <= now()-interval '14 days') as mature,
  count(*) filter(where joined <= now()-interval '14 days' and week_two) as returned_week_two,
  count(*) filter(where paid) as paid_accounts
from cohort;

with totals as (
  select (select count(*) from public.content_issue_reports
    where created_at>=now()-interval '30 days' and issue_type in ('content_error','wrong_answer')) as reports,
  (select count(*) from public.paper_study_sessions where started_at>=now()-interval '30 days') as sessions
)
select *,round(reports*1000.0/nullif(sessions,0),2) as reports_per_thousand_sessions from totals;

-- Match the public catalogue snapshot to the same eligibility conditions
-- as revision_paper_previews. Refresh the as-of date when updating counts.
select case when language='english' then level else exam end as exam_group,subject,count(*) as papers
from public.course_documents
where status='published' and doc_type='paper' and content_kind='paper'
  and permission_status='approved' and review_status='approved'
  and btrim(title)<>'' and btrim(markdown_content)<>''
group by 1,2 order by 1,2;
