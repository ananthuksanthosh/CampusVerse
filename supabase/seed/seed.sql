-- CampusVerse Seed Data
-- Run this after the initial migration to populate lookup data

-- ============================================================================
-- Characters (fictional identity pool - original/licensed-style avatars)
-- ============================================================================

insert into characters (name, display_name, avatar_url, is_available) values
  ('Guardian', 'The Guardian', '/avatars/guardian.svg', true),
  ('Sage', 'The Sage', '/avatars/sage.svg', true),
  ('Spark', 'Spark', '/avatars/spark.svg', true),
  ('Nova', 'Nova', '/avatars/nova.svg', true),
  ('Echo', 'Echo', '/avatars/echo.svg', true),
  ('Orbit', 'Orbit', '/avatars/orbit.svg', true),
  ('Pixel', 'Pixel', '/avatars/pixel.svg', true),
  ('Zephyr', 'Zephyr', '/avatars/zephyr.svg', true),
  ('Prism', 'Prism', '/avatars/prism.svg', true),
  ('Flux', 'Flux', '/avatars/flux.svg', true),
  ('Aura', 'Aura', '/avatars/aura.svg', true),
  ('Koda', 'Koda', '/avatars/koda.svg', true),
  ('Luma', 'Luma', '/avatars/luma.svg', true),
  ('Vex', 'Vex', '/avatars/vex.svg', true),
  ('Juno', 'Juno', '/avatars/juno.svg', true)
on conflict (name) do nothing;

-- ============================================================================
-- Departments
-- ============================================================================

delete from departments;

insert into departments (name, code) values
  ('BBA', 'BBA'),
  ('BCA', 'BCA'),
  ('BSc Mathematics', 'BSC_MATH'),
  ('BA Applied Economics', 'BA_ECON'),
  ('BSc Psychology', 'BSC_PSY'),
  ('BCom', 'BCOM'),
  ('BCom Fintech & AI', 'BCOM_FAI'),
  ('Integrated MSc Physics', 'MSC_PHY'),
  ('BSW', 'BSW'),
  ('BA English', 'BA_ENG'),
  ('MCA', 'MCA'),
  ('MHTM', 'MHTM'),
  ('MCom', 'MCOM'),
  ('MBA', 'MBA'),
  ('MSW', 'MSW'),
  ('MCMS', 'MCMS')
on conflict (name) do nothing;

-- ============================================================================
-- Academic Years
-- ============================================================================

insert into academic_years (name, level) values
  ('First Year', 1),
  ('Second Year', 2),
  ('Third Year', 3),
  ('Fourth Year', 4),
  ('Postgraduate', 5)
on conflict (name) do nothing;

-- ============================================================================
-- Chat Rooms
-- ============================================================================

insert into chat_rooms (name, slug, type, department, academic_year, description, is_private) values
  ('General Campus', 'general', 'general', null, null, 'Main public discussion room for all students', false),
  ('Campus Confessions', 'confessions', 'confessions', null, null, 'Anonymous public confessions and thoughts', false),
  ('Announcements', 'announcements', 'announcements', null, null, 'Admin-only announcements', true)
on conflict (slug) do nothing;

-- ============================================================================
-- NOTE: Admin user creation
-- ============================================================================
-- The admin user must be created through Supabase Auth (signup or invited),
-- then marked as admin via SQL or the Supabase Dashboard:
--
--   update profiles set is_admin = true where id = '<admin-user-id>';
--
-- Do not hardcode admin credentials in seed data.
