-- Server-only. Filter before scanning text, return only public preview fields.
create or replace function public.revision_paper_previews(p_exam text, p_subject text)
returns table(id uuid, title text, count integer)
language sql stable security invoker set search_path = ''
as $fn$
  select d.id,d.title::text,(
    select (count(distinct m[1])+count(*) filter(where m[2] is not null))::integer
    from regexp_matches(
      (regexp_split_to_array(d.markdown_content, '(?in)^#{1,6}\s+(?:corrig[eé]|correction|answer key|bar[eè]me)(?:\s|$)'))[1],
      '^\s*(?:#{1,6}\s*)?(?:[*_]{1,3})?(?:q(?:uestion)?\.?\s*(\d+)|(exercice\s+[a-z]?\d+|[gvcw]\d+[.)]))','gin') m
  ) as count
  from public.course_documents d
  where d.status='published' and d.doc_type='paper' and d.content_kind='paper'
    and d.permission_status='approved' and d.review_status='approved'
    and d.subject=p_subject and btrim(d.title)<>'' and btrim(d.markdown_content)<>''
    and case
      when d.language='english' and d.level='advanced' then 'cameroon-gce-a-level'
      when d.language='english' and d.level='ordinary' then 'cameroon-gce-o-level'
      when d.language='french' and d.exam='BEPC' then 'bepc-cameroun'
      when d.language='french' and d.exam='Probatoire' then 'probatoire-cameroun'
      when d.language='french' and d.exam='Baccalauréat' then 'baccalaureat-cameroun'
    end=p_exam
  order by d.title,d.id;
$fn$;
revoke all on function public.revision_paper_previews(text,text) from public, anon, authenticated;
grant execute on function public.revision_paper_previews(text,text) to service_role;
