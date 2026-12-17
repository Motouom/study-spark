-- Run only on a new disposable database.
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users select ('00000000-0000-4000-8000-00000000000'||i)::uuid from generate_series(1,4) i;
create function auth.uid() returns uuid language sql as $$select current_setting('fixture.uid',true)::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('app_metadata',jsonb_build_object('role',current_setting('fixture.role',true)))$$;
grant usage on schema auth to authenticated;
create table public.student_profiles(user_id uuid,name text);
insert into student_profiles select id,id::text from auth.users;
create table payment_transactions(user_id uuid,amount_xaf integer,status text,billing_interval text,created_at timestamptz);
create table admin_audit_logs(actor_id uuid,actor_email text,action text,target_table text,target_id text,details jsonb);
do $$ declare t text;begin foreach t in array array['structural_question_progress','topic_understanding_progress','paper_study_sessions','paper_study_checkpoints','paper_study_reflections','learner_notification_preferences','learner_notification_reads','streak_freezes'] loop execute format('create table %I(user_id uuid)',t);end loop;end;$$;
create function public.log_admin_action(text,text,text,jsonb) returns void language plpgsql security definer as $$begin perform public.assert_admin();insert into public.admin_audit_logs values(auth.uid(),'', $1,$2,$3,$4);end;$$;
create function public.list_allowed_course_documents()
returns table(id uuid,topic_id text,subject text,title text,language text,level text,class_levels text[],series text[],markdown_content text,content_kind text,updated_at timestamptz,access_status text,is_locked boolean)
language sql as $$select gen_random_uuid(),'','math','test','english','advanced','{}'::text[],'{}'::text[],body,kind,now(),'preview',locked from (values ('paper',E'Q1. test\nQ2. next\n## Correction\nQ3.',false),('cheatsheet',E'## A\n## B\n## Answers',false),('paper',null,true)) t(kind,body,locked)$$;
