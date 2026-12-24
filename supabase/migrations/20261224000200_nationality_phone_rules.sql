-- ============================================================================
-- Migration: Add per-country dial_code & phone validation rules to nationalities
-- ============================================================================

alter table public.nationalities
  add column if not exists dial_code text not null default '+256',
  add column if not exists phone_min_digits int not null default 9,
  add column if not exists phone_max_digits int not null default 10;

update public.nationalities set dial_code = '+256', phone_min_digits = 9, phone_max_digits = 9 where code = 'UG';
update public.nationalities set dial_code = '+254', phone_min_digits = 9, phone_max_digits = 9 where code = 'KE';
update public.nationalities set dial_code = '+255', phone_min_digits = 9, phone_max_digits = 9 where code = 'TZ';
update public.nationalities set dial_code = '+250', phone_min_digits = 9, phone_max_digits = 9 where code = 'RW';
update public.nationalities set dial_code = '+211', phone_min_digits = 9, phone_max_digits = 9 where code = 'SS';
update public.nationalities set dial_code = '+257', phone_min_digits = 8, phone_max_digits = 8 where code = 'BI';
update public.nationalities set dial_code = '+234', phone_min_digits = 10, phone_max_digits = 10 where code = 'NG';
update public.nationalities set dial_code = '+233', phone_min_digits = 9, phone_max_digits = 9 where code = 'GH';
update public.nationalities set dial_code = '+27', phone_min_digits = 9, phone_max_digits = 9 where code = 'ZA';
update public.nationalities set dial_code = '+44', phone_min_digits = 10, phone_max_digits = 10 where code = 'GB';
update public.nationalities set dial_code = '+1', phone_min_digits = 10, phone_max_digits = 10 where code in ('US', 'CA');
update public.nationalities set dial_code = '+49', phone_min_digits = 10, phone_max_digits = 11 where code = 'DE';
update public.nationalities set dial_code = '+91', phone_min_digits = 10, phone_max_digits = 10 where code = 'IN';
