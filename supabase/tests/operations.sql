begin;
set local role authenticated;
set local fixture.uid='00000000-0000-4000-8000-000000000001';
set local fixture.role='super_admin';
do $$declare a uuid:='00000000-0000-4000-8000-000000000002';b uuid:='00000000-0000-4000-8000-000000000003';begin
 assert public.current_admin_role()='super_admin';
 assert (select count(*)=7 from public.admin_list_roles());
 perform public.admin_assign_role(a,'moderator');
 assert (select count(*)=1 from public.admin_list_user_roles(a));
 perform public.admin_link_guardian(a,b,'parent');
 assert (select count(*)=1 from public.admin_list_guardian_links());
end;$$;
set local fixture.role='student';
set local fixture.uid='00000000-0000-4000-8000-000000000003';
do $$begin
 assert public.current_user_roles()='{}'::text[];
 begin perform public.admin_assign_role(auth.uid(),'platform_admin');raise exception 'unauthorized';exception when insufficient_privilege then null;end;
 begin perform public.admin_list_abuse_reports();raise exception 'unauthorized';exception when insufficient_privilege then null;end;
 begin perform public.admin_list_data_export_requests();raise exception 'unauthorized';exception when insufficient_privilege then null;end;
 assert public.get_my_data_export()#>>'{profile,name}'=auth.uid()::text;
 perform public.submit_abuse_report('privacy','Example synthetic case');
 assert (select sum(question_count)=2 and sum(topic_count)=2 from public.study_document_summaries());
 assert (select sum(question_count)=2 from public.study_course_outlines());
 assert (select count(*)=1 from public.study_document_summaries() where is_locked and question_count=0);
end;$$;
set local fixture.uid='00000000-0000-4000-8000-000000000002';
do $$begin
 assert public.current_user_roles()=array['moderator'];
 assert public.get_my_data_export()#>>'{profile,name}'=auth.uid()::text;
 perform public.admin_update_abuse_report((select id from public.admin_list_abuse_reports('open')),'resolved','reviewed');
 assert (select count(*)=1 from public.admin_list_abuse_reports('resolved'));
end;$$;
set local fixture.uid='00000000-0000-4000-8000-000000000001';
set local fixture.role='super_admin';
do $$begin
 perform public.admin_remove_role('00000000-0000-4000-8000-000000000002','moderator');
 assert (select count(*)=2 from public.admin_list_data_export_requests());
 assert not has_function_privilege('anon','public.get_my_data_export()','execute');
end;$$;
set local fixture.uid='00000000-0000-4000-8000-000000000002';
set local fixture.role='student';
do $$begin assert public.current_user_roles()='{}'::text[];end;$$;
rollback;
