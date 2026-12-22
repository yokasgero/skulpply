-- Prevent client-side privilege, payment, and grade-lock mutations.
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists student_grades_insert_owner on public.student_grades;
drop policy if exists student_grades_update_owner on public.student_grades;
drop policy if exists payments_insert_owner on public.payments;

revoke insert, update, delete on public.profiles, public.student_grades, public.payments
  from anon, authenticated;
grant select on public.profiles, public.student_grades, public.payments to authenticated;
grant update (country_code, gender, bachelors_field, theme_pref)
  on public.profiles to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, email, role, country_code, email_verified)
  values (
    new.id,
    new.email,
    case when requested_role = 'intl_student' then 'intl_student' else 'ug_student' end,
    new.raw_user_meta_data ->> 'country_code',
    new.email_confirmed_at is not null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
