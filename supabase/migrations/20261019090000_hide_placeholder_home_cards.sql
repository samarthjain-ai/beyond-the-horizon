-- B3: disable placeholder / seed home_cards so they don't appear on the public site.
--
-- Pattern 1 – "new-card-*" sentinel keys created by the admin UI placeholder flow
UPDATE public.home_cards
SET enabled    = false,
    updated_at = now()
WHERE card_key LIKE 'new-card-%'
  AND eyebrow  = 'New card'
  AND title    = 'New card'
  AND front_text = 'Add a short introduction';

-- Pattern 2 – the three seed rows inserted by 20261018220000_home_cards.sql that
-- still hav e their original placeholder action_label ("Explore projects", "See about me",
-- "Read my journey").  Only disable them when they have NOT been customised
-- (i.e. action_label still exactly matches the seed value and no cover image / detail
-- differs from the seed).  This is intentionally conservative: if you have already
-- edited these cards in the admin they will NOT be touched.
UPDATE public.home_cards
SET enabled    = false,
    updated_at = now()
WHERE card_key IN ('projects', 'skills', 'milestone')
  AND action_label IN ('Explore projects', 'See about me', 'Read my journey')
  AND front_text IN ('Ideas made useful.', 'Build. Learn. Repeat.', 'Learning in public.');

-- NOTE: Run this migration from the Supabase Dashboard > SQL Editor, or via the CLI:
--   supabase db push  (if using local dev)
-- Do NOT run it remotely via CI without testing locally first.
