-- Add three editable mini-card fields to the profile table.
-- These power the Focus / Currently / Community boxes in the About section.
-- All columns are nullable text with sensible defaults so existing rows are unaffected.

ALTER TABLE public.profile
  ADD COLUMN IF NOT EXISTS about_focus     text DEFAULT 'Applied AI',
  ADD COLUMN IF NOT EXISTS about_currently text DEFAULT 'B.Tech AI',
  ADD COLUMN IF NOT EXISTS about_community text DEFAULT 'MLSA';
