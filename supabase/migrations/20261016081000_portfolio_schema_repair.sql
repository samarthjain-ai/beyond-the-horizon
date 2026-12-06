Get-ChildItem .\src\components\site -Force -Recurse |
Select-Object Mode, Name, Length |
Format-Table -AutoSize -Wrap
-- Add the portfolio schema to an existing Supabase project without deleting
-- or replacing existing tables or rows. No portfolio content is seeded here.

DO $$
BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role::text = _role::text
  );
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Remove the old account-specific auto-promotion; assign the intended admin
-- explicitly after confirming the owner's Auth account.
DROP TRIGGER IF EXISTS on_auth_user_created_grant_admin ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_confirmed_grant_admin ON auth.users;
DROP FUNCTION IF EXISTS public.grant_owner_admin();

CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  tagline text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  objective text NOT NULL DEFAULT '',
  avatar_url text,
  resume_url text,
  resume_mode text NOT NULL DEFAULT 'auto',
  location text,
  city text,
  phone text,
  email_public text,
  linkedin_url text,
  github_url text,
  skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  hero_roles jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profile
  ADD COLUMN IF NOT EXISTS objective text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS resume_mode text NOT NULL DEFAULT 'auto',
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS linkedin_url text,
  ADD COLUMN IF NOT EXISTS github_url text,
  ADD COLUMN IF NOT EXISTS skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS hero_roles jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.site_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  label text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  is_custom boolean NOT NULL DEFAULT false,
  layout text NOT NULL DEFAULT 'text',
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  organization text NOT NULL,
  category text NOT NULL DEFAULT 'Microsoft',
  issued_on date,
  credential_id text,
  image_url text,
  file_url text,
  verify_url text,
  published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.certifications
  ADD COLUMN IF NOT EXISTS credential_id text;

CREATE TABLE IF NOT EXISTS public.participations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  organizer text NOT NULL,
  category text NOT NULL DEFAULT 'Hackathon',
  event_date date,
  description text DEFAULT '',
  image_url text,
  file_url text,
  published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution text NOT NULL,
  degree text NOT NULL,
  field text,
  start_date date,
  end_date date,
  description text DEFAULT '',
  logo_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.journey_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  milestone_date date,
  icon text DEFAULT 'sparkles',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL,
  organization text NOT NULL,
  type text NOT NULL DEFAULT 'Ambassador',
  start_date date,
  end_date date,
  description text DEFAULT '',
  logo_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  image_url text NOT NULL,
  caption text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tech_stack (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  icon text NOT NULL DEFAULT 'code',
  category text NOT NULL DEFAULT 'Language',
  orbit_ring integer NOT NULL DEFAULT 1,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stats_manual (
  key text PRIMARY KEY,
  label text NOT NULL,
  value integer NOT NULL DEFAULT 0,
  icon text DEFAULT 'sparkles',
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL DEFAULT '',
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_public boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.board_pieces (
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

-- Bring the two overlapping tables up to the fields this portfolio uses.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS short_desc text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS features jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS tech text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'AI',
  ADD COLUMN IF NOT EXISTS cover_url text,
  ADD COLUMN IF NOT EXISTS gallery jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS future text DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

ALTER TABLE public.social_links
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journey_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tech_stack ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stats_manual ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_pieces ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.profile, public.site_sections, public.projects,
  public.certifications, public.participations, public.education,
  public.journey_milestones, public.experiences, public.gallery_items,
  public.tech_stack, public.stats_manual, public.social_links, public.board_pieces,
  public.settings
TO anon, authenticated;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.profile, public.site_sections, public.projects,
  public.certifications, public.participations, public.education,
  public.journey_milestones, public.experiences, public.gallery_items,
  public.tech_stack, public.stats_manual, public.social_links, public.board_pieces,
  public.settings, public.user_roles TO authenticated;
GRANT ALL ON public.profile, public.site_sections, public.projects,
  public.certifications, public.participations, public.education,
  public.journey_milestones, public.experiences, public.gallery_items,
  public.tech_stack, public.stats_manual, public.social_links, public.board_pieces,
  public.settings, public.contact_messages, public.user_roles TO service_role;
REVOKE INSERT, UPDATE, DELETE ON public.projects, public.social_links, public.user_roles
FROM PUBLIC, anon;

DROP POLICY IF EXISTS roles_self_read ON public.user_roles;
CREATE POLICY roles_self_read ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS roles_read_limit ON public.user_roles;
CREATE POLICY roles_read_limit ON public.user_roles AS RESTRICTIVE
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS roles_admin_write ON public.user_roles;
CREATE POLICY roles_admin_write ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS roles_insert_limit ON public.user_roles;
CREATE POLICY roles_insert_limit ON public.user_roles AS RESTRICTIVE
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS roles_update_limit ON public.user_roles;
CREATE POLICY roles_update_limit ON public.user_roles AS RESTRICTIVE
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS roles_delete_limit ON public.user_roles;
CREATE POLICY roles_delete_limit ON public.user_roles AS RESTRICTIVE
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS profile_read ON public.profile;
CREATE POLICY profile_read ON public.profile FOR SELECT USING (true);
DROP POLICY IF EXISTS profile_admin_write ON public.profile;
CREATE POLICY profile_admin_write ON public.profile FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS sections_public_read ON public.site_sections;
CREATE POLICY sections_public_read ON public.site_sections FOR SELECT USING (true);
DROP POLICY IF EXISTS sections_admin_write ON public.site_sections;
CREATE POLICY sections_admin_write ON public.site_sections FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS projects_public_read ON public.projects;
CREATE POLICY projects_public_read ON public.projects FOR SELECT USING (published = true);
DROP POLICY IF EXISTS projects_admin_read_all ON public.projects;
CREATE POLICY projects_admin_read_all ON public.projects FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS projects_admin_write ON public.projects;
CREATE POLICY projects_admin_write ON public.projects FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS projects_anon_read_limit ON public.projects;
CREATE POLICY projects_anon_read_limit ON public.projects AS RESTRICTIVE
  FOR SELECT TO anon USING (published = true);
DROP POLICY IF EXISTS projects_auth_read_limit ON public.projects;
CREATE POLICY projects_auth_read_limit ON public.projects AS RESTRICTIVE
  FOR SELECT TO authenticated
  USING (published = true OR public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS projects_insert_limit ON public.projects;
CREATE POLICY projects_insert_limit ON public.projects AS RESTRICTIVE
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS projects_update_limit ON public.projects;
CREATE POLICY projects_update_limit ON public.projects AS RESTRICTIVE
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS projects_delete_limit ON public.projects;
CREATE POLICY projects_delete_limit ON public.projects AS RESTRICTIVE
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS certs_public_read ON public.certifications;
CREATE POLICY certs_public_read ON public.certifications FOR SELECT USING (published = true);
DROP POLICY IF EXISTS certs_admin_write ON public.certifications;
CREATE POLICY certs_admin_write ON public.certifications FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS part_public_read ON public.participations;
CREATE POLICY part_public_read ON public.participations FOR SELECT USING (published = true);
DROP POLICY IF EXISTS part_admin_write ON public.participations;
CREATE POLICY part_admin_write ON public.participations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS edu_read ON public.education;
CREATE POLICY edu_read ON public.education FOR SELECT USING (true);
DROP POLICY IF EXISTS edu_admin_write ON public.education;
CREATE POLICY edu_admin_write ON public.education FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS journey_read ON public.journey_milestones;
CREATE POLICY journey_read ON public.journey_milestones FOR SELECT USING (true);
DROP POLICY IF EXISTS journey_admin_write ON public.journey_milestones;
CREATE POLICY journey_admin_write ON public.journey_milestones FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS exp_read ON public.experiences;
CREATE POLICY exp_read ON public.experiences FOR SELECT USING (true);
DROP POLICY IF EXISTS exp_admin_write ON public.experiences;
CREATE POLICY exp_admin_write ON public.experiences FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS gallery_read ON public.gallery_items;
CREATE POLICY gallery_read ON public.gallery_items FOR SELECT USING (true);
DROP POLICY IF EXISTS gallery_admin_write ON public.gallery_items;
CREATE POLICY gallery_admin_write ON public.gallery_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS tech_read ON public.tech_stack;
CREATE POLICY tech_read ON public.tech_stack FOR SELECT USING (true);
DROP POLICY IF EXISTS tech_admin_write ON public.tech_stack;
CREATE POLICY tech_admin_write ON public.tech_stack FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS stats_read ON public.stats_manual;
CREATE POLICY stats_read ON public.stats_manual FOR SELECT USING (true);
DROP POLICY IF EXISTS stats_admin_write ON public.stats_manual;
CREATE POLICY stats_admin_write ON public.stats_manual FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS social_read ON public.social_links;
CREATE POLICY social_read ON public.social_links FOR SELECT USING (true);
DROP POLICY IF EXISTS social_admin_write ON public.social_links;
CREATE POLICY social_admin_write ON public.social_links FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS social_insert_limit ON public.social_links;
CREATE POLICY social_insert_limit ON public.social_links AS RESTRICTIVE
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS social_update_limit ON public.social_links;
CREATE POLICY social_update_limit ON public.social_links AS RESTRICTIVE
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS social_delete_limit ON public.social_links;
CREATE POLICY social_delete_limit ON public.social_links AS RESTRICTIVE
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS contact_insert_valid ON public.contact_messages;
CREATE POLICY contact_insert_valid ON public.contact_messages FOR INSERT
  WITH CHECK (
    char_length(name) BETWEEN 1 AND 200
    AND char_length(email) BETWEEN 3 AND 320
    AND char_length(message) BETWEEN 1 AND 5000
    AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );
DROP POLICY IF EXISTS contact_admin_read ON public.contact_messages;
CREATE POLICY contact_admin_read ON public.contact_messages FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS contact_admin_update ON public.contact_messages;
CREATE POLICY contact_admin_update ON public.contact_messages FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS contact_admin_delete ON public.contact_messages;
CREATE POLICY contact_admin_delete ON public.contact_messages FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS settings_public_read ON public.settings;
CREATE POLICY settings_public_read ON public.settings FOR SELECT USING (is_public = true);
DROP POLICY IF EXISTS settings_admin_write ON public.settings;
CREATE POLICY settings_admin_write ON public.settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS board_read ON public.board_pieces;
CREATE POLICY board_read ON public.board_pieces FOR SELECT USING (true);
DROP POLICY IF EXISTS board_admin_write ON public.board_pieces;
CREATE POLICY board_admin_write ON public.board_pieces FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP TRIGGER IF EXISTS trg_profile_updated ON public.profile;
CREATE TRIGGER trg_profile_updated BEFORE UPDATE ON public.profile
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
DROP TRIGGER IF EXISTS site_sections_set_updated_at ON public.site_sections;
CREATE TRIGGER site_sections_set_updated_at BEFORE UPDATE ON public.site_sections
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
DROP TRIGGER IF EXISTS trg_projects_updated ON public.projects;
CREATE TRIGGER trg_projects_updated BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
DROP TRIGGER IF EXISTS trg_certs_updated ON public.certifications;
CREATE TRIGGER trg_certs_updated BEFORE UPDATE ON public.certifications
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
DROP TRIGGER IF EXISTS trg_part_updated ON public.participations;
CREATE TRIGGER trg_part_updated BEFORE UPDATE ON public.participations
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
DROP TRIGGER IF EXISTS trg_stats_updated ON public.stats_manual;
CREATE TRIGGER trg_stats_updated BEFORE UPDATE ON public.stats_manual
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
DROP TRIGGER IF EXISTS trg_settings_updated ON public.settings;
CREATE TRIGGER trg_settings_updated BEFORE UPDATE ON public.settings
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
DROP TRIGGER IF EXISTS trg_board_updated ON public.board_pieces;
CREATE TRIGGER trg_board_updated BEFORE UPDATE ON public.board_pieces
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio-media', 'portfolio-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS portfolio_media_public_read ON storage.objects;
CREATE POLICY portfolio_media_public_read ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio-media');
DROP POLICY IF EXISTS portfolio_media_admin_insert ON storage.objects;
CREATE POLICY portfolio_media_admin_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'portfolio-media' AND public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS portfolio_media_admin_update ON storage.objects;
CREATE POLICY portfolio_media_admin_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'portfolio-media' AND public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (bucket_id = 'portfolio-media' AND public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS portfolio_media_admin_delete ON storage.objects;
CREATE POLICY portfolio_media_admin_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'portfolio-media' AND public.has_role(auth.uid(), 'admin'::public.app_role));
