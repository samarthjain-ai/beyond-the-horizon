CREATE TABLE public.board_pieces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  piece text NOT NULL,
  label text NOT NULL,
  section_key text NOT NULL,
  square text NOT NULL DEFAULT 'e1',
  intro text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.board_pieces TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.board_pieces TO authenticated;
GRANT ALL ON public.board_pieces TO service_role;

ALTER TABLE public.board_pieces ENABLE ROW LEVEL SECURITY;

CREATE POLICY board_read ON public.board_pieces FOR SELECT USING (true);
CREATE POLICY board_admin_write ON public.board_pieces FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_board_updated BEFORE UPDATE ON public.board_pieces
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

INSERT INTO public.board_pieces (piece, label, section_key, square, intro, sort_order) VALUES
  ('king',   'About',        'about',        'e1', 'Identity, philosophy and vision.', 1),
  ('queen',  'Projects',     'projects',     'd1', 'Selected work and case studies.', 2),
  ('rook',   'Skills',       'skills',       'a1', 'Languages, frameworks and tools.', 3),
  ('bishop', 'Experience',   'experience',   'c1', 'Roles, leadership and collaborations.', 4),
  ('knight', 'Journey',      'journey',      'b1', 'Education, learning and growth.', 5),
  ('pawn',   'Achievements', 'achievements', 'f2', 'Certifications, hackathons and milestones.', 6);
