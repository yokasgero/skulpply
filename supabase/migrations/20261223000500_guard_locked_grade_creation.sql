create or replace function public.can_create_student_grade_draft()
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select not exists (
    select 1
    from public.student_grades
    where user_id = (select auth.uid())
      and lock_state <> 'draft'
  );
$$;

revoke all on function public.can_create_student_grade_draft() from public, anon;
grant execute on function public.can_create_student_grade_draft() to authenticated;

drop policy if exists student_grades_insert_draft_owner on public.student_grades;
create policy student_grades_insert_draft_owner on public.student_grades
  for insert
  with check (
    auth.uid() = user_id
    and lock_state = 'draft'
    and computed_weights_json is null
    and locked_at is null
    and public.can_create_student_grade_draft()
  );
