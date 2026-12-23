alter table public.student_grades
  add column if not exists subsidiary_json jsonb,
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists student_grades_one_draft_per_user
  on public.student_grades (user_id)
  where lock_state = 'draft';

drop policy if exists student_grades_insert_draft_owner on public.student_grades;
create policy student_grades_insert_draft_owner on public.student_grades
  for insert
  with check (
    auth.uid() = user_id
    and lock_state = 'draft'
    and computed_weights_json is null
    and locked_at is null
  );

drop policy if exists student_grades_update_draft_owner on public.student_grades;
create policy student_grades_update_draft_owner on public.student_grades
  for update
  using (auth.uid() = user_id and lock_state = 'draft')
  with check (
    auth.uid() = user_id
    and lock_state = 'draft'
    and computed_weights_json is null
    and locked_at is null
  );

grant insert (
  user_id,
  curriculum_type,
  olevel_json,
  alevel_json,
  subsidiary_json,
  alevel_year
) on public.student_grades to authenticated;

grant update (
  curriculum_type,
  olevel_json,
  alevel_json,
  subsidiary_json,
  alevel_year
) on public.student_grades to authenticated;
