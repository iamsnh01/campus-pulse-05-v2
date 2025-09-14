-- Extend clubs with affiliation fields
alter table public.clubs
  add column if not exists tagline text,
  add column if not exists department text,
  add column if not exists faculty_advisor text;


