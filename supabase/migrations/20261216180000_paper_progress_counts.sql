-- Return counts only for readable papers with saved progress. Both sources
-- perform their own permission checks. Do not expose bodies or locked rows.
create or replace function public.paper_progress_counts(paper_ids uuid[], staff boolean default false)
returns table(document_id uuid, question_count integer)
language sql stable security invoker set search_path = ''
as $fn$
  with allowed as (
    select a.id, a.markdown_content from public.admin_list_course_documents('published') a
      where staff and a.content_kind = 'paper' and a.id = any(paper_ids)
    union all
    select l.id, l.markdown_content from public.list_allowed_course_documents() l
      where not staff and not l.is_locked and l.content_kind = 'paper' and l.id = any(paper_ids)
  )
  select d.id, (count(distinct m[1]) + count(*) filter (where m[2] is not null))::integer
  from allowed d
  cross join lateral regexp_matches(
    (regexp_split_to_array(d.markdown_content, '(?in)^#{1,6}\s+(?:corrig[eé]|correction|answer key|bar[eè]me)(?:\s|$)'))[1],
    '^\s*(?:#{1,6}\s*)?(?:[*_]{1,3})?(?:q(?:uestion)?\.?\s*(\d+)|(exercice\s+[a-z]?\d+|[gvcw]\d+[.)]))','gin') m
  group by d.id;
$fn$;
revoke all on function public.paper_progress_counts(uuid[],boolean) from public,anon;
grant execute on function public.paper_progress_counts(uuid[],boolean) to authenticated;
