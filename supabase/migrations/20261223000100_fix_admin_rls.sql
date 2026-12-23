-- Use a SECURITY DEFINER role check to prevent recursive profiles RLS policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles for select
  using (public.is_admin());

drop policy if exists "student_grades_select_owner_admin" on public.student_grades;
create policy "student_grades_select_owner_admin" on public.student_grades for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "grade_unlock_requests_select_owner_admin" on public.grade_unlock_requests;
create policy "grade_unlock_requests_select_owner_admin" on public.grade_unlock_requests for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "grade_unlock_requests_update_admin" on public.grade_unlock_requests;
create policy "grade_unlock_requests_update_admin" on public.grade_unlock_requests for update
  using (public.is_admin());

drop policy if exists "weighting_rules_write_admin" on public.weighting_rules;
create policy "weighting_rules_write_admin" on public.weighting_rules for all
  using (public.is_admin());

drop policy if exists "universities_write_admin" on public.universities;
create policy "universities_write_admin" on public.universities for all
  using (public.is_admin());

drop policy if exists "courses_write_admin" on public.courses;
create policy "courses_write_admin" on public.courses for all
  using (public.is_admin());

drop policy if exists "opportunities_write_admin" on public.opportunities;
create policy "opportunities_write_admin" on public.opportunities for all
  using (public.is_admin());

drop policy if exists "flagged_links_select_reporter_admin" on public.flagged_links;
create policy "flagged_links_select_reporter_admin" on public.flagged_links for select
  using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "flagged_links_update_admin" on public.flagged_links;
create policy "flagged_links_update_admin" on public.flagged_links for update
  using (public.is_admin());

drop policy if exists "payments_select_owner_admin" on public.payments;
create policy "payments_select_owner_admin" on public.payments for select
  using (auth.uid() = user_id or public.is_admin());
