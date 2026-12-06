-- Add optional image_url to journey_milestones.
-- Nullable so existing entries without an image are unaffected.

ALTER TABLE public.journey_milestones
  ADD COLUMN IF NOT EXISTS image_url text DEFAULT NULL;
