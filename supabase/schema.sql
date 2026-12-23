-- ============================================================================
-- Skulpply — Supabase Schema & Row-Level Security (RLS)
-- Master Specification v1.0 (Dec 22, 2026)
-- Strict backend-enforced role separation: ug_student | intl_student | admin
-- ============================================================================

-- Enable extensions
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Profiles & role separation
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  role text not null check (role in ('ug_student', 'intl_student', 'admin')),
  country_code text,
  gender text,
  email_verified bool default false,
  bachelors_field text,
  ug_matching_paid bool default false,
  theme_pref text check (theme_pref in ('light', 'dark', 'system')) default 'system',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 2. Ugandan submissions & grade lock state machine
--    draft → submitted → locked (DGateway webhook) → unlock_requested
--    → admin_unlocked → locked
-- ---------------------------------------------------------------------------
create table student_grades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  curriculum_type text not null check (curriculum_type in ('old', 'new')), -- 'old' D1–F9 | 'new' A–E
  olevel_json jsonb,
  alevel_json jsonb,
  subsidiary_json jsonb,
  alevel_year int,
  lock_state text not null check (lock_state in ('draft','submitted','locked','unlock_requested','admin_unlocked')) default 'draft',
  computed_weights_json jsonb,
  locked_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table grade_unlock_requests (
  id uuid primary key default gen_random_uuid(),
  grade_id uuid references student_grades(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  reason text not null,
  status text not null check (status in ('pending','approved','rejected')) default 'pending',
  reviewed_by uuid references profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 3. Configurable weighting rules (zero code deploys for MoES 2027/2028)
--    Admin → Rules Config: Old/New O-Level weights, A-Level scale, female bonus
-- ---------------------------------------------------------------------------
create table weighting_rules (
  id uuid primary key default gen_random_uuid(),
  curriculum_type text not null check (curriculum_type in ('old', 'new')),
  level text not null, -- 'olevel' | 'alevel' | 'subsidiary' | 'bonus'
  grade_code text not null,
  weight_value numeric not null default 0,
  female_bonus numeric not null default 0,
  effective_year text not null,
  is_active bool not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 4. Institutions & courses (NCHE registry: 64 universities + ODAIs/OTIs/campuses)
-- ---------------------------------------------------------------------------
create table universities (
  id uuid primary key default gen_random_uuid(),
  nche_code text unique,
  name text not null,
  type text not null check (type in ('public', 'private')),
  district text,
  accreditation_status text,
  official_url text,
  created_at timestamptz default now()
);

create table courses (
  id uuid primary key default gen_random_uuid(),
  university_id uuid references universities(id) on delete cascade not null,
  name text not null,
  code text,
  award_level text not null check (award_level in ('degree','diploma','hec','certificate')),
  duration_years numeric,
  tuition_ugx int,            -- course tuition per semester (UGX)
  functional_fees_ugx int,    -- functional fees billed separately when published
  cutoff_govt numeric,        -- official previous-intake cut-off (public/government)
  cutoff_private numeric,     -- cut-off for private sponsorship
  essential_subjects jsonb,   -- essential (principal pass required) subjects
  relevant_subjects jsonb,    -- relevant subjects
  intake_year text,
  source_pdf_url text,        -- link to source PDF/memo for scraper audit
  status text not null default 'active',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 5. Verified Opportunities Basket & anti-scam moderation
--    4-layer verification: official domain → admin approval → link health → report
-- ---------------------------------------------------------------------------
create table opportunities (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('scholarship','fellowship','bootcamp')),
  title text not null,
  provider text not null,
  official_domain text not null,
  apply_url text not null,
  eligible_countries text[] not null default '{}',   -- region eligibility lock
  coverage text,
  deadline date,
  verified_by uuid references profiles(id),
  status text not null check (status in ('pending','approved','archived')) default 'pending',
  last_link_check timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table flagged_links (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid references opportunities(id) on delete cascade not null,
  reporter_id uuid references profiles(id) on delete cascade not null,
  reason text not null,
  resolution text check (resolution in ('suspended','safe','banned_domain')),
  resolved_by uuid references profiles(id),
  created_at timestamptz default now()
);

create table saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  item_type text not null check (item_type in ('opportunity','master_field')),
  item_key text not null,
  created_at timestamptz default now(),
  unique (user_id, item_type, item_key)
);

-- ---------------------------------------------------------------------------
-- 6. Payments & audit ledger (DGateway unified: iotec / relworx / stripe)
-- ---------------------------------------------------------------------------
create table payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  provider text not null check (provider in ('dgateway')),
  rail text not null check (rail in ('iotec','relworx','stripe')),
  purpose text not null check (purpose in ('ug_matching','basket_monthly','basket_yearly')),
  amount numeric not null,
  currency text not null,
  tax_and_fees numeric not null default 0,
  external_ref text unique not null,   -- DGateway transaction reference
  status text not null check (status in ('pending','succeeded','failed','refunded')) default 'pending',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index idx_student_grades_user on student_grades(user_id);
create unique index student_grades_one_draft_per_user
  on student_grades (user_id) where lock_state = 'draft';
create index idx_grade_unlock_requests_grade on grade_unlock_requests(grade_id);
create index idx_courses_university on courses(university_id);
create index idx_courses_award_level on courses(award_level);
create index idx_opportunities_type on opportunities(type);
create index idx_opportunities_status on opportunities(status);
create index idx_opportunities_deadline on opportunities(deadline);
create index idx_payments_user on payments(user_id);
create index idx_payments_external_ref on payments(external_ref);

-- ---------------------------------------------------------------------------
-- 7. Row-Level Security (RLS)
--    Backend-enforced role isolation. Unpaid clients never receive full
--    opportunity URLs or unlocked course lists from API responses.
-- ---------------------------------------------------------------------------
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

alter table profiles enable row level security;
alter table student_grades enable row level security;
alter table grade_unlock_requests enable row level security;
alter table weighting_rules enable row level security;
alter table universities enable row level security;
alter table courses enable row level security;
alter table opportunities enable row level security;
alter table flagged_links enable row level security;
alter table saved_items enable row level security;
alter table payments enable row level security;

-- Profiles: users read own profile; admins read all
create policy "profiles_select_own" on profiles for select
  using (auth.uid() = id);
create policy "profiles_select_admin" on profiles for select
  using (public.is_admin());
create policy "profiles_update_own" on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Student grades: owners + admins
create policy "student_grades_select_owner_admin" on student_grades for select
  using (
    auth.uid() = user_id
    or public.is_admin()
  );
create policy "student_grades_insert_draft_owner" on student_grades for insert
  with check (
    auth.uid() = user_id
    and lock_state = 'draft'
    and computed_weights_json is null
    and locked_at is null
    and public.can_create_student_grade_draft()
  );
create policy "student_grades_update_draft_owner" on student_grades for update
  using (auth.uid() = user_id and lock_state = 'draft')
  with check (
    auth.uid() = user_id
    and lock_state = 'draft'
    and computed_weights_json is null
    and locked_at is null
  );
-- Grade unlock requests: owners + admins
create policy "grade_unlock_requests_select_owner_admin" on grade_unlock_requests for select
  using (
    auth.uid() = user_id
    or public.is_admin()
  );
create policy "grade_unlock_requests_insert_owner" on grade_unlock_requests for insert
  with check (auth.uid() = user_id);
create policy "grade_unlock_requests_update_admin" on grade_unlock_requests for update
  using (public.is_admin());
grant select, insert, update on grade_unlock_requests to authenticated;

-- Weighting rules: public read, admin write
create policy "weighting_rules_select_all" on weighting_rules for select using (true);
create policy "weighting_rules_write_admin" on weighting_rules for all
  using (public.is_admin());
grant select on weighting_rules to anon, authenticated;
grant insert, update, delete on weighting_rules to authenticated;

-- Universities & courses: public read, admin write
create policy "universities_select_all" on universities for select using (true);
create policy "universities_write_admin" on universities for all
  using (public.is_admin());
create policy "courses_select_all" on courses for select using (true);
create policy "courses_write_admin" on courses for all
  using (public.is_admin());
grant select on universities, courses to anon, authenticated;
grant insert, update, delete on universities, courses to authenticated;

-- Opportunities: public read approved only; admin all
create policy "opportunities_select_approved" on opportunities for select
  using (status = 'approved');
create policy "opportunities_write_admin" on opportunities for all
  using (public.is_admin());
grant select on opportunities to anon, authenticated;
grant insert, update, delete on opportunities to authenticated;

-- Flagged links: reporter + admin
create policy "flagged_links_select_reporter_admin" on flagged_links for select
  using (
    auth.uid() = reporter_id
    or public.is_admin()
  );
create policy "flagged_links_insert_reporter" on flagged_links for insert
  with check (auth.uid() = reporter_id);
create policy "flagged_links_update_admin" on flagged_links for update
  using (public.is_admin());
grant select, insert, update on flagged_links to authenticated;

-- Saved opportunities and study fields: private to their owner
create policy "saved_items_select_owner" on saved_items for select
  using (auth.uid() = user_id);
create policy "saved_items_insert_owner" on saved_items for insert
  with check (auth.uid() = user_id);
create policy "saved_items_delete_owner" on saved_items for delete
  using (auth.uid() = user_id);

-- Payments: owner + admin
create policy "payments_select_owner_admin" on payments for select
  using (
    auth.uid() = user_id
    or public.is_admin()
  );
revoke insert, update, delete on profiles, student_grades, payments from anon, authenticated;
grant select on profiles, student_grades, payments to authenticated;
grant insert (user_id, curriculum_type, olevel_json, alevel_json, subsidiary_json, alevel_year)
  on student_grades to authenticated;
grant update (curriculum_type, olevel_json, alevel_json, subsidiary_json, alevel_year)
  on student_grades to authenticated;
grant update (country_code, gender, bachelors_field, theme_pref) on profiles to authenticated;
grant select, insert, delete on saved_items to authenticated;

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

create or replace function public.sync_profile_email_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is distinct from old.email_confirmed_at then
    update public.profiles
    set email_verified = new.email_confirmed_at is not null
    where id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function public.sync_profile_email_verification()
  from public, anon, authenticated;

create trigger on_auth_user_email_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute function public.sync_profile_email_verification();

-- ---------------------------------------------------------------------------
-- 8. Seed: weighting rules (Old D1–F9 PUJAB reference + female bonus)
--    MoES 2026/2027 admissions notes. Editable via Admin → Rules Config.
-- ---------------------------------------------------------------------------
insert into weighting_rules (curriculum_type, level, grade_code, weight_value, female_bonus, effective_year, is_active) values
-- Old curriculum A-Level principals: A=6, B=5, C=4, D=3, E=2, O=1, F=0
('old','alevel','A',6,0,'2026/2027',true),
('old','alevel','B',5,0,'2026/2027',true),
('old','alevel','C',4,0,'2026/2027',true),
('old','alevel','D',3,0,'2026/2027',true),
('old','alevel','E',2,0,'2026/2027',true),
('old','alevel','O',1,0,'2026/2027',true),
('old','alevel','F',0,0,'2026/2027',true),
-- Old curriculum O-Level: Distinction D1–D2=0.3, Credit C3–C6=0.2, Pass P7–P8=0.1, Fail 9=0.0
('old','olevel','D1',0.3,0,'2026/2027',true),
('old','olevel','D2',0.3,0,'2026/2027',true),
('old','olevel','C3',0.2,0,'2026/2027',true),
('old','olevel','C4',0.2,0,'2026/2027',true),
('old','olevel','C5',0.2,0,'2026/2027',true),
('old','olevel','C6',0.2,0,'2026/2027',true),
('old','olevel','P7',0.1,0,'2026/2027',true),
('old','olevel','P8',0.1,0,'2026/2027',true),
('old','olevel','9',0.0,0,'2026/2027',true),
-- Subsidiary subjects (General Paper, Sub-Maths, Computer Studies) grades D1–C6 = +1.0
('old','subsidiary','D1',1.0,0,'2026/2027',true),
('old','subsidiary','D2',1.0,0,'2026/2027',true),
('old','subsidiary','C3',1.0,0,'2026/2027',true),
('old','subsidiary','C4',1.0,0,'2026/2027',true),
('old','subsidiary','C5',1.0,0,'2026/2027',true),
('old','subsidiary','C6',1.0,0,'2026/2027',true),
-- Female affirmative bonus +1.5
('old','bonus','female',0,1.5,'2026/2027',true),
-- New-curriculum UACE keeps the A-Level scale; NLSC O-Level A–E remains unset
-- until an official MoES conversion is published.
('new','alevel','A',6,0,'2026/2027',true),
('new','alevel','B',5,0,'2026/2027',true),
('new','alevel','C',4,0,'2026/2027',true),
('new','alevel','D',3,0,'2026/2027',true),
('new','alevel','E',2,0,'2026/2027',true),
('new','alevel','O',1,0,'2026/2027',true),
('new','alevel','F',0,0,'2026/2027',true),
('new','olevel','A',0,0,'2026/2027',false),
('new','olevel','B',0,0,'2026/2027',false),
('new','olevel','C',0,0,'2026/2027',false),
('new','olevel','D',0,0,'2026/2027',false),
('new','olevel','E',0,0,'2026/2027',false),
('new','subsidiary','D1',1.0,0,'2026/2027',true),
('new','subsidiary','D2',1.0,0,'2026/2027',true),
('new','subsidiary','C3',1.0,0,'2026/2027',true),
('new','subsidiary','C4',1.0,0,'2026/2027',true),
('new','subsidiary','C5',1.0,0,'2026/2027',true),
('new','subsidiary','C6',1.0,0,'2026/2027',true),
('new','bonus','female',0,1.5,'2026/2027',true);

-- ---------------------------------------------------------------------------
-- 9. Seed: 10 public universities (PUJAB) — NCHE registry
-- ---------------------------------------------------------------------------
insert into universities (nche_code, name, type, district, accreditation_status) values
('MAK','Makerere University','public','Kampala','Accredited'),
('MUST','Mbarara University of Science and Technology','public','Mbarara','Accredited'),
('KYU','Kyambogo University','public','Kampala','Accredited'),
('GU','Gulu University','public','Gulu','Accredited'),
('BUST','Busitema University','public','Busia','Accredited'),
('MUNI','Muni University','public','Arua','Accredited'),
('KAB','Kabale University','public','Kabale','Accredited'),
('LIU','Lira University','public','Lira','Accredited'),
('SU','Soroti University','public','Soroti','Accredited'),
('MMU','Mountains of the Moon University','public','Fort Portal','Accredited');

-- ---------------------------------------------------------------------------
-- Helper: updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language 'plpgsql';

create trigger trg_student_grades_updated_at before update on student_grades
  for each row execute function update_updated_at_column();
create trigger trg_weighting_rules_updated_at before update on weighting_rules
  for each row execute function update_updated_at_column();
create trigger trg_courses_updated_at before update on courses
  for each row execute function update_updated_at_column();
create trigger trg_opportunities_updated_at before update on opportunities
  for each row execute function update_updated_at_column();
