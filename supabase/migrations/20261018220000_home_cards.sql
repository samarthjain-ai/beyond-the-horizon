CREATE TABLE IF NOT EXISTS public.home_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_key text NOT NULL UNIQUE,
  eyebrow text NOT NULL DEFAULT '',
  title text NOT NULL,
  front_text text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT '',
  action_label text NOT NULL DEFAULT 'Explore',
  target_section text NOT NULL DEFAULT 'projects'
    CHECK (target_section ~ '^[a-z0-9-]+$'),
  icon text NOT NULL DEFAULT 'sparkles'
    CHECK (icon IN ('folder-kanban', 'braces', 'sparkles')),
  accent text NOT NULL DEFAULT 'gold'
    CHECK (accent IN ('gold', 'ice', 'violet')),
  enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.home_cards TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.home_cards TO authenticated;
GRANT ALL ON public.home_cards TO service_role;

ALTER TABLE public.home_cards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS home_cards_public_read ON public.home_cards;
CREATE POLICY home_cards_public_read ON public.home_cards
  FOR SELECT USING (true);

DROP POLICY IF EXISTS home_cards_admin_write ON public.home_cards;
CREATE POLICY home_cards_admin_write ON public.home_cards
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP TRIGGER IF EXISTS trg_home_cards_updated ON public.home_cards;
CREATE TRIGGER trg_home_cards_updated
  BEFORE UPDATE ON public.home_cards
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

INSERT INTO public.home_cards (
  card_key, eyebrow, title, front_text, detail, action_label, target_section,
  icon, accent, enabled, sort_order
)
VALUES
  (
    'projects', '01 · Selected work', 'Projects', 'Ideas made useful.',
    'Explore AI, machine-learning, and Python projects built to solve real problems.',
    'Explore projects', 'projects', 'folder-kanban', 'gold', true, 1
  ),
  (
    'skills', '02 · Current toolkit', 'Skills', 'Build. Learn. Repeat.',
    'Python · Machine Learning · Generative AI · FastAPI',
    'See about me', 'about', 'braces', 'ice', true, 2
  ),
  (
    'milestone', '03 · Along the way', 'Milestone', 'Learning in public.',
    'B.Tech Artificial Intelligence student and Google Student Ambassador.',
    'Read my journey', 'journey', 'sparkles', 'violet', true, 3
  )
ON CONFLICT (card_key) DO NOTHING;
