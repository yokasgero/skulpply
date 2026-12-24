-- ============================================================================
-- Migration: Nationalities table (Admin-managed), Sign-Up profile fields,
-- Brevo OTP verification table, and seed courses/opportunities.
-- ============================================================================

-- 1. Extend profiles for full sign-up data
alter table public.profiles
  add column if not exists full_name text,
  add column if not exists phone text,
  add column if not exists education_type text check (education_type in ('old', 'new'));

-- Allow authenticated users to update their own full_name, phone, education_type
grant update (full_name, phone, education_type, country_code, gender, bachelors_field, theme_pref)
  on public.profiles to authenticated;

-- Update auth user creation trigger to capture sign-up metadata
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
  requested_edu text := new.raw_user_meta_data ->> 'education_type';
begin
  insert into public.profiles (
    id, email, role, full_name, phone, country_code, education_type, email_verified
  )
  values (
    new.id,
    new.email,
    case when requested_role = 'intl_student' then 'intl_student' else 'ug_student' end,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    upper(nullif(trim(new.raw_user_meta_data ->> 'country_code'), '')),
    case when requested_edu in ('old', 'new') then requested_edu else 'old' end,
    new.email_confirmed_at is not null
  )
  on conflict (id) do update set
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    phone = coalesce(excluded.phone, public.profiles.phone),
    country_code = coalesce(excluded.country_code, public.profiles.country_code),
    education_type = coalesce(excluded.education_type, public.profiles.education_type);
  return new;
end;
$$;

-- 2. Admin-managed Nationalities table
create table if not exists public.nationalities (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (code ~ '^[A-Z]{2}$'),
  name text not null,
  is_active bool not null default true,
  created_at timestamptz default now()
);

alter table public.nationalities enable row level security;

create policy "nationalities_select_active" on public.nationalities
  for select using (is_active = true or public.is_admin());

create policy "nationalities_write_admin" on public.nationalities
  for all using (public.is_admin());

grant select on public.nationalities to anon, authenticated;
grant insert, update, delete on public.nationalities to authenticated;

insert into public.nationalities (code, name, is_active) values
  ('UG', 'Uganda', true),
  ('KE', 'Kenya', true),
  ('TZ', 'Tanzania', true),
  ('RW', 'Rwanda', true),
  ('SS', 'South Sudan', true),
  ('BI', 'Burundi', true),
  ('NG', 'Nigeria', true),
  ('GH', 'Ghana', true),
  ('ZA', 'South Africa', true),
  ('GB', 'United Kingdom', true),
  ('US', 'United States', true),
  ('CA', 'Canada', true),
  ('DE', 'Germany', true),
  ('IN', 'India', true)
on conflict (code) do nothing;

-- 3. Brevo Email OTP Verifications (server-only via service role)
create table if not exists public.email_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  email text not null,
  code text not null,
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz default now()
);

alter table public.email_verifications enable row level security;
revoke all on public.email_verifications from public, anon, authenticated;

-- 4. Seed private universities (UCU, UMU) & initial NCHE courses for live PUJAB matching
insert into public.universities (nche_code, name, type, district, accreditation_status) values
  ('UCU', 'Uganda Christian University', 'private', 'Mukono', 'Chartered'),
  ('UMU', 'Uganda Martyrs University', 'private', 'Mpigi', 'Chartered')
on conflict (nche_code) do nothing;

insert into public.courses (
  university_id, name, code, award_level, duration_years, tuition_ugx, functional_fees_ugx,
  cutoff_govt, cutoff_private, essential_subjects, relevant_subjects, intake_year, status
)
select u.id, v.name, v.code, v.award_level, v.duration_years, v.tuition_ugx, v.functional_fees_ugx,
       v.cutoff_govt, v.cutoff_private, v.essential_subjects::jsonb, v.relevant_subjects::jsonb, '2026/2027', 'active'
from (values
  ('MAK', 'Bachelor of Science in Computer Science', 'CSC', 'degree', 3, 1550000, 340000, 38.6, 35.0, '["Mathematics","Physics"]', '["Economics","Chemistry","ICT"]'),
  ('MAK', 'Bachelor of Science in Software Engineering', 'BSE', 'degree', 4, 1650000, 340000, 41.0, 37.8, '["Mathematics","Physics"]', '["Chemistry","ICT","Economics"]'),
  ('MAK', 'Bachelor of Civil Engineering', 'CIV', 'degree', 4, 1750000, 340000, 42.5, 39.0, '["Mathematics","Physics"]', '["Chemistry","Technical Drawing"]'),
  ('MAK', 'Bachelor of Medicine and Bachelor of Surgery', 'MAM', 'degree', 5, 2100000, 340000, 45.2, 42.0, '["Biology","Chemistry"]', '["Physics","Mathematics"]'),
  ('MAK', 'Diploma in Civil Engineering', 'DCE', 'diploma', 2, 950000, 220000, null, null, '["Mathematics"]', '["Physics"]'),
  ('KYU', 'Bachelor of Engineering in Telecommunications', 'ETE', 'degree', 4, 1480000, 310000, 40.1, 36.5, '["Mathematics","Physics"]', '["Chemistry","ICT"]'),
  ('KYU', 'Bachelor of Information Technology and Computing', 'BITC', 'degree', 3, 1320000, 310000, 36.4, 33.0, '["Mathematics"]', '["Physics","Economics","ICT"]'),
  ('MUNI', 'Bachelor of Science in Information Technology', 'BIT', 'degree', 3, 1200000, 280000, 34.2, 30.5, '["Mathematics"]', '["Physics","ICT","Economics"]'),
  ('MUST', 'Bachelor of Science in Software Engineering', 'BSE', 'degree', 4, 1500000, 290000, 39.5, 36.0, '["Mathematics","Physics"]', '["Chemistry","ICT"]'),
  ('GU', 'Bachelor of Science in Computer Science', 'GCS', 'degree', 3, 1250000, 260000, 33.8, 30.0, '["Mathematics"]', '["Physics","Economics"]'),
  ('UCU', 'Bachelor of Science in Information Technology', 'BSIT', 'degree', 3, 2450000, 420000, null, null, '[]', '["Mathematics","ICT"]'),
  ('UMU', 'Bachelor of Science in Computer Science', 'BSCS', 'degree', 3, 2180000, 380000, null, null, '[]', '["Mathematics","Physics"]'),
  ('UCU', 'Higher Education Certificate in Science', 'HEC-S', 'hec', 1, 1100000, 250000, null, null, '[]', '[]')
) as v(nche_code, name, code, award_level, duration_years, tuition_ugx, functional_fees_ugx, cutoff_govt, cutoff_private, essential_subjects, relevant_subjects)
join public.universities u on u.nche_code = v.nche_code
where not exists (
  select 1 from public.courses c where c.university_id = u.id and c.code = v.code
);

-- 5. Seed Verified Opportunities (strictly region-locked)
insert into public.opportunities (type, title, provider, official_domain, apply_url, eligible_countries, coverage, deadline, status)
select v.type, v.title, v.provider, v.official_domain, v.apply_url, v.eligible_countries, v.coverage, v.deadline::date, 'approved'
from (values
  ('scholarship', 'Mastercard Foundation Scholars Program', 'Makerere University', 'mak.ac.ug', 'https://mcfsp.mak.ac.ug/', array['UG'], 'Full Tuition + Stipend', '2027-03-31'),
  ('bootcamp', 'Refactory Software Engineering Bootcamp', 'Refactory Uganda', 'refactory.academy', 'https://refactory.academy/', array['UG','KE','RW'], 'Partial / Full Scholarship', '2027-02-28'),
  ('fellowship', 'DAAD In-Region East Africa Fellowship', 'DAAD', 'daad.de', 'https://www.daad.de/en/', array['UG','KE','TZ','RW'], 'Full Tuition + Monthly Allowance', '2027-04-15'),
  ('scholarship', 'Gates Cambridge Postgraduate Scholarship', 'University of Cambridge', 'cambridge.ac.uk', 'https://www.gatescambridge.org/', array['UG','KE','TZ','RW','NG','GH','ZA','IN'], 'Full Tuition + Grant', '2027-01-15')
) as v(type, title, provider, official_domain, apply_url, eligible_countries, coverage, deadline)
where not exists (
  select 1 from public.opportunities o where o.title = v.title
);
