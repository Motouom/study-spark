create or replace function public.study_course_outlines()
returns table(id uuid,topic_id text,subject text,title text,language text,level text,class_levels text[],series text[],
content_kind text,updated_at timestamptz,access_status text,is_locked boolean,question_count integer,topic_count integer, outline text, word_count integer)
language sql stable security invoker set search_path='' as $summary$
 select d.id,d.topic_id,d.subject,d.title,d.language,d.level,d.class_levels,d.series,d.content_kind,d.updated_at,d.access_status,d.is_locked,
 case when d.is_locked or d.content_kind<>'paper' then 0 else
 (select (count(distinct m[1]::numeric)+count(*) filter(where m[2] is not null))::integer
 from regexp_matches((regexp_split_to_array(d.markdown_content,'(?in)^#{1,6}\s+(?:corrig[eé]|correction|answer key|bar[eè]me)(?:\s|$)'))[1],
 '^\s*(?:#{1,6}\s*)?(?:[*_]{1,3})?(?:q(?:uestion)?\.?\s*(\d+)|(exercice\s+[a-z]?\d+|[gvcw]\d+[.)]))','gin') m) end,
 case when d.is_locked or coalesce(d.markdown_content,'')='' or d.content_kind not in ('course','cheatsheet') then 0 else
 greatest(1,(select count(*)::integer from regexp_matches(d.markdown_content,'^## (.+)$','gn') h
 where btrim(h[1]) !~* '^(how to use this course|practice questions?|answers?)$')) end
,
 case when not d.is_locked and d.content_kind='course' then
 (select string_agg(m[1],E'\n' order by n) from regexp_matches(d.markdown_content,'^(#{2,3} .+)$','gn') with ordinality as headings(m,n)) end,
 case when not d.is_locked and d.content_kind='course' then cardinality(regexp_split_to_array(d.markdown_content,'\s+')) else 0 end
 from public.list_allowed_course_documents() d;
$summary$;
revoke all on function public.study_course_outlines() from public,anon;
grant execute on function public.study_course_outlines() to authenticated;
notify pgrst,'reload schema';
