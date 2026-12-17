-- Preserve existing JWT administrators. New data stays behind explicit, owner-aware RPCs.
create schema if not exists study_private;
revoke all on schema study_private from public, anon;
grant usage on schema study_private to authenticated;
create table if not exists public.app_roles (
  id text primary key,
  label text not null,
  description text not null default '',
  is_staff boolean not null default false,
  rank integer not null default 0
);

alter table public.app_roles enable row level security;

insert into public.app_roles (id, label, description, is_staff, rank) values
  ('student',        'Student',        'Learner with a study profile and progress.', false, 10),
  ('teacher',        'Teacher',        'Educator who can author and review content.', true, 20),
  ('parent',         'Parent / Guardian', 'Guardian linked to one or more students.', false, 30),
  ('school_admin',   'School Admin',   'Administers a school and its linked students.', true, 40),
  ('content_admin',  'Content Admin',  'Writes, publishes, and reviews platform content.', true, 50),
  ('moderator',      'Moderator',      'Reviews abuse reports and moderates community content.', true, 60),
  ('platform_admin', 'Platform Admin', 'Full platform control: roles, settings, plans, data.', true, 100)
on conflict (id) do nothing;
create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null references public.app_roles(id) on delete cascade,
  school_id uuid,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.user_roles enable row level security;
create table if not exists public.guardian_links (
  id uuid primary key default gen_random_uuid(),
  guardian_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  relationship text not null default 'parent',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (guardian_id, student_id)
);

alter table public.guardian_links enable row level security;
create table if not exists public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null,
  target_id text not null,
  category text not null,
  description text not null default '',
  status text not null default 'open',
  moderator_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.abuse_reports enable row level security;
create table if not exists public.data_export_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'requested',
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  download_url text
);

alter table public.data_export_requests enable row level security;
alter table public.app_roles enable row level security;
revoke all on public.app_roles from public, anon, authenticated;
alter table public.user_roles enable row level security;
revoke all on public.user_roles from public, anon, authenticated;
alter table public.guardian_links enable row level security;
revoke all on public.guardian_links from public, anon, authenticated;
alter table public.abuse_reports enable row level security;
revoke all on public.abuse_reports from public, anon, authenticated;
alter table public.data_export_requests enable row level security;
revoke all on public.data_export_requests from public, anon, authenticated;

create index if not exists guardian_student_idx on public.guardian_links(student_id);
create index if not exists report_queue_idx on public.abuse_reports(status,created_at desc);
create index if not exists export_owner_idx on public.data_export_requests(user_id,requested_at desc);
create index if not exists role_grant_idx on public.user_roles(granted_by);

create or replace function study_private.roles_for_session() returns text[]
language sql stable security definer set search_path='' as $$
 select coalesce(array_agg(distinct r) filter(where r is not null),'{}'::text[])
 from (
   select role r from public.user_roles where user_id=auth.uid() and school_id is null
   union all
   select case auth.jwt()->'app_metadata'->>'role'
    when 'super_admin' then 'platform_admin' when 'admin' then 'content_admin'
    when 'reviewer' then 'moderator' end where auth.uid() is not null
 ) x;
$$;
revoke all on function study_private.roles_for_session() from public,anon;
grant execute on function study_private.roles_for_session() to authenticated;
create or replace function public.current_user_roles() returns text[]
language sql stable security invoker set search_path='' as $$
 select study_private.roles_for_session();
$$;
revoke all on function public.current_user_roles() from public,anon;
grant execute on function public.current_user_roles() to authenticated;

-- Only the global platform role inherits all legacy administrator operations.
create or replace function public.current_admin_role() returns text
language sql stable security definer set search_path='' as $$
 select case when 'platform_admin'=any(study_private.roles_for_session()) then 'super_admin'
 else nullif(auth.jwt()->'app_metadata'->>'role','') end
$$;
create or replace function study_private.require_scope(allowed text[]) returns void
language plpgsql stable security invoker set search_path='' as $$
begin
 if auth.uid() is null or not (study_private.roles_for_session() && allowed)
 then raise exception 'This action requires additional permissions' using errcode='42501';end if;
end;
$$;
revoke all on function study_private.require_scope(text[]) from public,anon,authenticated;

-- Additional authors may use the existing document functions without inheriting billing,
-- learner lists or any unrelated legacy RPC. Only change the reviewed guard site.
do $upgrade$
declare f record; definition text;
begin
 for f in select oid from pg_proc where pronamespace='public'::regnamespace
 and proname in ('admin_list_course_documents','admin_list_topics','admin_upsert_topic',
 'admin_upsert_course_document','admin_unpublish_course_document','admin_archive_course_document',
 'admin_delete_course_document','admin_resolve_content_issue_report','log_admin_action') loop
   definition:=pg_get_functiondef(f.oid);
   if position('perform public.assert_admin();' in definition)>0 then
     execute replace(definition,'perform public.assert_admin();',
       'perform study_private.require_scope(array[''platform_admin'',''content_admin'']);');
   end if;
 end loop;
 for f in select oid from pg_proc where pronamespace='public'::regnamespace and proname='admin_list_content_issue_reports' and prosecdef loop
 definition:=pg_get_functiondef(f.oid);
 if position('where public.is_admin()' in definition)>0 then
 execute replace(definition,'where public.is_admin()', 'where (public.is_admin() or ''content_admin''=any(study_private.roles_for_session()))');
 end if;
 end loop;
end;
$upgrade$;

create or replace function study_private.admin_list_abuse_reports(p_status text default null) returns setof public.abuse_reports
language plpgsql stable security definer set search_path='' as $rpc$
begin
  perform study_private.require_scope(array['platform_admin','moderator','content_admin']);
  return query
    select *
    from public.abuse_reports
    where p_status is null or status = p_status
    order by created_at desc;
end;
$rpc$;
revoke all on function study_private.admin_list_abuse_reports(text) from public,anon;
grant execute on function study_private.admin_list_abuse_reports(text) to authenticated;

create or replace function public.admin_list_abuse_reports(p_status text default null) returns setof public.abuse_reports
language sql stable security invoker set search_path='' as $rpc$
select * from study_private.admin_list_abuse_reports($1);
$rpc$;
revoke all on function public.admin_list_abuse_reports(text) from public,anon;
grant execute on function public.admin_list_abuse_reports(text) to authenticated;

create or replace function study_private.admin_update_abuse_report(p_report_id uuid, p_status text, p_notes text default '') returns void
language plpgsql volatile security definer set search_path='' as $rpc$
declare
  v_old_status text;
begin
  perform study_private.require_scope(array['platform_admin','moderator','content_admin']);

  if p_status not in ('open','reviewing','resolved','rejected','archived') then raise exception 'Invalid status'; end if;
  select status into v_old_status
  from public.abuse_reports
  where id = p_report_id for update;

  if not found then
    raise exception 'abuse report not found';
  end if;

  update public.abuse_reports
  set status = p_status,
      moderator_notes = coalesce(p_notes, moderator_notes),
      updated_at = now()
  where id = p_report_id;

  insert into public.admin_audit_logs(actor_id,actor_email,action,target_table,target_id,details)
  values(auth.uid(),coalesce(auth.jwt()->>'email','unknown'),'abuse_report.status_change','abuse_reports',p_report_id::text,
  jsonb_build_object('old_status',v_old_status,'new_status',p_status));
end;
$rpc$;
revoke all on function study_private.admin_update_abuse_report(uuid,text,text) from public,anon;
grant execute on function study_private.admin_update_abuse_report(uuid,text,text) to authenticated;

create or replace function public.admin_update_abuse_report(p_report_id uuid, p_status text, p_notes text default '') returns void
language sql volatile security invoker set search_path='' as $rpc$
select study_private.admin_update_abuse_report($1,$2,$3);
$rpc$;
revoke all on function public.admin_update_abuse_report(uuid,text,text) from public,anon;
grant execute on function public.admin_update_abuse_report(uuid,text,text) to authenticated;

create or replace function study_private.admin_list_roles() returns setof public.app_roles
language plpgsql stable security definer set search_path='' as $rpc$
begin
  perform study_private.require_scope(array['platform_admin','moderator','content_admin','teacher','school_admin']);
  return query select * from public.app_roles order by rank;
end;
$rpc$;
revoke all on function study_private.admin_list_roles() from public,anon;
grant execute on function study_private.admin_list_roles() to authenticated;

create or replace function public.admin_list_roles() returns setof public.app_roles
language sql stable security invoker set search_path='' as $rpc$
select * from study_private.admin_list_roles();
$rpc$;
revoke all on function public.admin_list_roles() from public,anon;
grant execute on function public.admin_list_roles() to authenticated;

create or replace function study_private.admin_list_user_roles(p_user_id uuid) returns setof public.user_roles
language plpgsql stable security definer set search_path='' as $rpc$
begin
  perform study_private.require_scope(array['platform_admin']);
  return query
    select *
    from public.user_roles
    where user_id = p_user_id
    order by role;
end;
$rpc$;
revoke all on function study_private.admin_list_user_roles(uuid) from public,anon;
grant execute on function study_private.admin_list_user_roles(uuid) to authenticated;

create or replace function public.admin_list_user_roles(p_user_id uuid) returns setof public.user_roles
language sql stable security invoker set search_path='' as $rpc$
select * from study_private.admin_list_user_roles($1);
$rpc$;
revoke all on function public.admin_list_user_roles(uuid) from public,anon;
grant execute on function public.admin_list_user_roles(uuid) to authenticated;

create or replace function study_private.admin_assign_role(p_user_id uuid, p_role text, p_school_id uuid default null) returns void
language plpgsql volatile security definer set search_path='' as $rpc$
begin
  perform study_private.require_scope(array['platform_admin']);
  if p_user_id=auth.uid() then raise exception 'Cannot change your own roles';end if;

  if p_school_id is not null then raise exception 'School-scoped grants are unavailable';end if;
  if not exists (select 1 from public.app_roles where id = p_role) then
    raise exception 'unknown role';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'user not found';
  end if;

  insert into public.user_roles (user_id, role, school_id, granted_by)
  values (p_user_id, p_role, p_school_id, auth.uid())
  on conflict (user_id, role) do update
    set school_id = excluded.school_id,
        granted_by = excluded.granted_by;

  perform public.log_admin_action(
    'role.assign',
    'user_roles',
    p_user_id::text,
    jsonb_build_object('role', p_role, 'school_id', p_school_id)
  );
end;
$rpc$;
revoke all on function study_private.admin_assign_role(uuid,text,uuid) from public,anon;
grant execute on function study_private.admin_assign_role(uuid,text,uuid) to authenticated;

create or replace function public.admin_assign_role(p_user_id uuid, p_role text, p_school_id uuid default null) returns void
language sql volatile security invoker set search_path='' as $rpc$
select study_private.admin_assign_role($1,$2,$3);
$rpc$;
revoke all on function public.admin_assign_role(uuid,text,uuid) from public,anon;
grant execute on function public.admin_assign_role(uuid,text,uuid) to authenticated;

create or replace function study_private.admin_remove_role(p_user_id uuid, p_role text) returns void
language plpgsql volatile security definer set search_path='' as $rpc$
begin
  perform study_private.require_scope(array['platform_admin']);
  if p_user_id=auth.uid() then raise exception 'Cannot change your own roles';end if;

  delete from public.user_roles
  where user_id = p_user_id and role = p_role;

  if not found then
    raise exception 'role assignment not found';
  end if;

  perform public.log_admin_action(
    'role.remove',
    'user_roles',
    p_user_id::text,
    jsonb_build_object('role', p_role)
  );
end;
$rpc$;
revoke all on function study_private.admin_remove_role(uuid,text) from public,anon;
grant execute on function study_private.admin_remove_role(uuid,text) to authenticated;

create or replace function public.admin_remove_role(p_user_id uuid, p_role text) returns void
language sql volatile security invoker set search_path='' as $rpc$
select study_private.admin_remove_role($1,$2);
$rpc$;
revoke all on function public.admin_remove_role(uuid,text) from public,anon;
grant execute on function public.admin_remove_role(uuid,text) to authenticated;

create or replace function study_private.admin_list_guardian_links() returns setof public.guardian_links
language plpgsql stable security definer set search_path='' as $rpc$
begin
  perform study_private.require_scope(array['platform_admin']);
  return query select * from public.guardian_links order by created_at desc;
end;
$rpc$;
revoke all on function study_private.admin_list_guardian_links() from public,anon;
grant execute on function study_private.admin_list_guardian_links() to authenticated;

create or replace function public.admin_list_guardian_links() returns setof public.guardian_links
language sql stable security invoker set search_path='' as $rpc$
select * from study_private.admin_list_guardian_links();
$rpc$;
revoke all on function public.admin_list_guardian_links() from public,anon;
grant execute on function public.admin_list_guardian_links() to authenticated;

create or replace function study_private.admin_list_data_export_requests() returns setof public.data_export_requests
language plpgsql stable security definer set search_path='' as $rpc$
begin
  perform study_private.require_scope(array['platform_admin']);
  return query select * from public.data_export_requests order by requested_at desc;
end;
$rpc$;
revoke all on function study_private.admin_list_data_export_requests() from public,anon;
grant execute on function study_private.admin_list_data_export_requests() to authenticated;

create or replace function public.admin_list_data_export_requests() returns setof public.data_export_requests
language sql stable security invoker set search_path='' as $rpc$
select * from study_private.admin_list_data_export_requests();
$rpc$;
revoke all on function public.admin_list_data_export_requests() from public,anon;
grant execute on function public.admin_list_data_export_requests() to authenticated;

create or replace function study_private.admin_link_guardian(p_guardian_id uuid, p_student_id uuid, p_relationship text default 'parent') returns void
language plpgsql volatile security definer set search_path='' as $rpc$
begin
  if p_student_id=p_guardian_id or length(btrim(p_relationship)) not between 1 and 60 then raise exception 'Invalid guardian link';end if;
  perform study_private.require_scope(array['platform_admin']);

  insert into public.guardian_links (guardian_id, student_id, relationship, status)
  values (p_guardian_id, p_student_id, coalesce(p_relationship, 'parent'), 'active')
  on conflict (guardian_id, student_id) do update
    set relationship = excluded.relationship,
        status = 'active',
        updated_at = now();

  perform public.log_admin_action(
    'guardian.link',
    'guardian_links',
    p_student_id::text,
    jsonb_build_object('guardian_id', p_guardian_id, 'relationship', p_relationship)
  );
end;
$rpc$;
revoke all on function study_private.admin_link_guardian(uuid,uuid,text) from public,anon;
grant execute on function study_private.admin_link_guardian(uuid,uuid,text) to authenticated;

create or replace function public.admin_link_guardian(p_guardian_id uuid, p_student_id uuid, p_relationship text default 'parent') returns void
language sql volatile security invoker set search_path='' as $rpc$
select study_private.admin_link_guardian($1,$2,$3);
$rpc$;
revoke all on function public.admin_link_guardian(uuid,uuid,text) from public,anon;
grant execute on function public.admin_link_guardian(uuid,uuid,text) to authenticated;

create or replace function study_private.get_my_data_export() returns jsonb
language plpgsql volatile security definer set search_path='' as $rpc$
declare
 owner_id uuid:=auth.uid();
 payload jsonb;
begin
 if owner_id is null then raise exception 'Sign in required' using errcode='42501';end if;
 select jsonb_build_object('user_id',owner_id,'email',auth.jwt()->>'email','generated_at',now(),
   'profile',(select to_jsonb(p)-'expo_push_token' from public.student_profiles p where p.user_id=owner_id),
   'roles',study_private.roles_for_session(),
   'payments',coalesce((select jsonb_agg(jsonb_build_object('amount_xaf',amount_xaf,'status',status,'billing_interval',billing_interval,'created_at',created_at)) from public.payment_transactions where user_id=owner_id),'[]'::jsonb),
   'structural_question_progress',coalesce((select jsonb_agg(to_jsonb(x)) from public.structural_question_progress x where x.user_id=owner_id),'[]'::jsonb),
   'topic_understanding_progress',coalesce((select jsonb_agg(to_jsonb(x)) from public.topic_understanding_progress x where x.user_id=owner_id),'[]'::jsonb),
   'paper_study_sessions',coalesce((select jsonb_agg(to_jsonb(x)) from public.paper_study_sessions x where x.user_id=owner_id),'[]'::jsonb),
   'paper_study_checkpoints',coalesce((select jsonb_agg(to_jsonb(x)) from public.paper_study_checkpoints x where x.user_id=owner_id),'[]'::jsonb),
   'paper_study_reflections',coalesce((select jsonb_agg(to_jsonb(x)) from public.paper_study_reflections x where x.user_id=owner_id),'[]'::jsonb),
   'learner_notification_preferences',coalesce((select jsonb_agg(to_jsonb(x)) from public.learner_notification_preferences x where x.user_id=owner_id),'[]'::jsonb),
   'learner_notification_reads',coalesce((select jsonb_agg(to_jsonb(x)) from public.learner_notification_reads x where x.user_id=owner_id),'[]'::jsonb),
   'streak_freezes',coalesce((select jsonb_agg(to_jsonb(x)) from public.streak_freezes x where x.user_id=owner_id),'[]'::jsonb)
 ) into payload;
 insert into public.data_export_requests(user_id,status,completed_at) values(owner_id,'completed',now());
 return payload;
end;
$rpc$;
revoke all on function study_private.get_my_data_export() from public,anon;
grant execute on function study_private.get_my_data_export() to authenticated;

create or replace function public.get_my_data_export() returns jsonb
language sql volatile security invoker set search_path='' as $rpc$
select study_private.get_my_data_export();
$rpc$;
revoke all on function public.get_my_data_export() from public,anon;
grant execute on function public.get_my_data_export() to authenticated;

create or replace function study_private.submit_abuse_report(p_category text,p_description text) returns void
language plpgsql volatile security definer set search_path='' as $rpc$
begin
 if auth.uid() is null or length(btrim(p_description)) not between 10 and 2000 or p_category not in ('harassment','privacy','other') then raise exception 'Invalid report';end if;
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 if (select count(*) from public.abuse_reports where reporter_id=auth.uid() and created_at>now()-interval '1 hour')>=5 then raise exception 'Report limit reached';end if;
 insert into public.abuse_reports(reporter_id,target_type,target_id,category,description)
 values(auth.uid(),'app','studyspark',p_category,btrim(p_description));
end;
$rpc$;
revoke all on function study_private.submit_abuse_report(text,text) from public,anon;
grant execute on function study_private.submit_abuse_report(text,text) to authenticated;

create or replace function public.submit_abuse_report(p_category text,p_description text) returns void
language sql volatile security invoker set search_path='' as $rpc$
select study_private.submit_abuse_report($1,$2);
$rpc$;
revoke all on function public.submit_abuse_report(text,text) from public,anon;
grant execute on function public.submit_abuse_report(text,text) to authenticated;

-- Preserve the application permission decision before computing any counts.
create or replace function public.study_document_summaries()
returns table(id uuid,topic_id text,subject text,title text,language text,level text,class_levels text[],series text[],
content_kind text,updated_at timestamptz,access_status text,is_locked boolean,question_count integer,topic_count integer)
language sql stable security invoker set search_path='' as $summary$
 select d.id,d.topic_id,d.subject,d.title,d.language,d.level,d.class_levels,d.series,d.content_kind,d.updated_at,d.access_status,d.is_locked,
 case when d.is_locked or d.content_kind<>'paper' then 0 else
 (select (count(distinct m[1]::numeric)+count(*) filter(where m[2] is not null))::integer
 from regexp_matches((regexp_split_to_array(d.markdown_content,'(?in)^#{1,6}\s+(?:corrig[eé]|correction|answer key|bar[eè]me)(?:\s|$)'))[1],
 '^\s*(?:#{1,6}\s*)?(?:[*_]{1,3})?(?:q(?:uestion)?\.?\s*(\d+)|(exercice\s+[a-z]?\d+|[gvcw]\d+[.)]))','gin') m) end,
 case when d.is_locked or coalesce(d.markdown_content,'')='' or d.content_kind not in ('course','cheatsheet') then 0 else
 greatest(1,(select count(*)::integer from regexp_matches(d.markdown_content,'^## (.+)$','gn') h
 where btrim(h[1]) !~* '^(how to use this course|practice questions?|answers?)$')) end
 from public.list_allowed_course_documents() d;
$summary$;
revoke all on function public.study_document_summaries() from public,anon;
grant execute on function public.study_document_summaries() to authenticated;
notify pgrst,'reload schema';
