-- Run atomically. Keep accounts, billing and shared document identifiers.
lock table public.student_profiles, public.topics, public.questions, public.course_documents in share row exclusive mode;

-- Reject unexpected additions to the reviewed list and prevent cascading learner-data loss.
do $check$
declare n int; ref record; linked boolean;
begin
  perform 1 from public.course_documents where class_levels = array['seconde'] for update;
  get diagnostics n = row_count;
  if n>56 or exists (
    select from public.course_documents where class_levels=array['seconde']
      and (language <> 'french' or content_kind <> 'paper' or markdown_content not ilike '%seconde%')
  ) then raise exception 'Review unexpected Seconde content first'; end if;
  for ref in
    select c.conrelid::regclass as tbl,a.attname as col
    from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
    where c.confrelid='public.course_documents'::regclass and c.contype='f'
  loop
    execute format('select exists(select from %s x join public.course_documents d on x.%I=d.id where d.class_levels=array[''seconde''])',ref.tbl,ref.col) into linked;
    if linked then raise exception 'Review linked rows in %',ref.tbl;end if;
  end loop;
end;
$check$;

delete from public.course_documents where class_levels=array['seconde'];

update public.course_documents
set title=replace(title,'Seconde et Première','Première'),
    markdown_content=replace(replace(markdown_content,'Seconde et Première','Première'),
      ', whether you are in Form 3, Form 4, or Form 5',''),
    source_reference=replace(source_reference,'Seconde et Première','Première')
where title like 'Seconde et Première%' or markdown_content like '%, whether you are in Form 3, Form 4, or Form 5%';

-- Keep the order of the remaining class tags. Refuse to orphan any other content.
do $tags$
declare
  allowed text[]:=array['form_5','lower_sixth','upper_sixth','troisieme','premiere','terminale'];
  tbl regclass;
  orphan boolean;
begin
  foreach tbl in array array['public.course_documents'::regclass,'public.topics'::regclass,'public.questions'::regclass]
  loop
    execute format('select exists(select from %s where cardinality(class_levels)>0 and not class_levels && $1)',tbl) into orphan using allowed;
    if orphan then raise exception 'Review unassigned content in %',tbl;end if;
    execute format('update %s set class_levels=array(select v from unnest(class_levels) v where v=any($1)) where not class_levels <@ $1',tbl) using allowed;
    execute format('alter table %s add constraint supported_class_levels check (class_levels <@ %L::text[])',tbl,allowed);
  end loop;
end;
$tags$;

update public.student_profiles set class_level='form_5'
where class_level in ('form_3','form_4') and level='ordinary';
alter table public.student_profiles drop constraint if exists student_profiles_class_level_check;
alter table public.student_profiles add constraint student_profiles_class_level_check
  check (class_level in ('form_5','lower_sixth','upper_sixth','troisieme','premiere','terminale'));

-- Preserve the deployed leaderboard signature and grants.
do $board$
declare f regprocedure:=to_regprocedure('public.list_level_leaderboard()');
begin
 if f is not null then
 execute replace(pg_get_functiondef(f),
   $$'sixieme','cinquieme','quatrieme','troisieme','seconde','premiere','terminale'$$,
   $$'troisieme','premiere','terminale'$$);
 end if;
end;
$board$;
notify pgrst,'reload schema';
