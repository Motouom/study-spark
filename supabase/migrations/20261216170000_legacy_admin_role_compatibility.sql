-- Compatibility for installations still using trusted app_metadata roles.
-- Leave the full role model from database/supabase/070 in place if installed.
do $migration$
begin
  if to_regprocedure('public.current_user_roles()') is null then
    create function public.current_user_roles() returns text[]
    language sql stable security invoker set search_path = ''
    as $roles$
      select case when auth.uid() is null then '{}'::text[] else
        case auth.jwt()->'app_metadata'->>'role'
          when 'super_admin' then array['platform_admin']
          when 'admin' then array['content_admin']
          when 'reviewer' then array['moderator']
          else '{}'::text[] end end
    $roles$;
    revoke all on function public.current_user_roles() from public, anon;
    grant execute on function public.current_user_roles() to authenticated;
  end if;
  if to_regclass('public.user_roles') is null and to_regprocedure('public.assert_admin()') is not null then
    create or replace function public.assert_admin() returns void
    language plpgsql stable security definer set search_path = ''
    as $guard$
    begin
      if auth.uid() is null or coalesce(public.current_admin_role(),'') not in ('admin','super_admin') then
        raise exception 'admin access required' using errcode = '42501';
      end if;
    end;
    $guard$;
  end if;
end;
$migration$;
notify pgrst, 'reload schema';
