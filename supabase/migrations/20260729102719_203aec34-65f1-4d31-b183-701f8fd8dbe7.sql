
-- === ROLES ===
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE POLICY "roles_self_read" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "roles_admin_write" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Bootstrap: allow the very first signed-in user to claim admin, once.
CREATE OR REPLACE FUNCTION public.claim_first_admin()
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  existing INT;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT COUNT(*) INTO existing FROM public.user_roles WHERE role = 'admin';
  IF existing > 0 THEN RETURN FALSE; END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (auth.uid(), 'admin');
  RETURN TRUE;
END; $$;
GRANT EXECUTE ON FUNCTION public.claim_first_admin() TO authenticated;

-- Shared updated_at trigger
CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- === PROFILE (singleton row) ===
CREATE TABLE public.profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Samarth Jain',
  tagline TEXT NOT NULL DEFAULT 'AI Engineer & Microsoft Learn Student Ambassador',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  resume_url TEXT,
  location TEXT,
  email_public TEXT,
  hero_roles JSONB NOT NULL DEFAULT '["AI Engineer","ML Enthusiast","Generative AI Learner","Python Developer","Tech Explorer"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profile TO anon, authenticated;
GRANT ALL ON public.profile TO authenticated;
GRANT ALL ON public.profile TO service_role;
ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profile_read" ON public.profile FOR SELECT USING (true);
CREATE POLICY "profile_admin_write" ON public.profile FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_profile_updated BEFORE UPDATE ON public.profile FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- === SOCIAL LINKS ===
CREATE TABLE public.social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL,
  url TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'link',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.social_links TO anon, authenticated;
GRANT ALL ON public.social_links TO authenticated;
GRANT ALL ON public.social_links TO service_role;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "social_read" ON public.social_links FOR SELECT USING (true);
CREATE POLICY "social_admin_write" ON public.social_links FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- === PROJECTS ===
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_desc TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  problem TEXT DEFAULT '',
  solution TEXT DEFAULT '',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  tech TEXT[] NOT NULL DEFAULT '{}',
  category TEXT NOT NULL DEFAULT 'AI',
  cover_url TEXT,
  gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  github_url TEXT,
  live_url TEXT,
  challenges TEXT DEFAULT '',
  future TEXT DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  published BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.projects TO anon, authenticated;
GRANT ALL ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "projects_public_read" ON public.projects FOR SELECT USING (published = true);
CREATE POLICY "projects_admin_read_all" ON public.projects FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "projects_admin_write" ON public.projects FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_projects_updated BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- === CERTIFICATIONS ===
CREATE TABLE public.certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Microsoft',
  issued_on DATE,
  image_url TEXT,
  file_url TEXT,
  verify_url TEXT,
  published BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.certifications TO anon, authenticated;
GRANT ALL ON public.certifications TO authenticated;
GRANT ALL ON public.certifications TO service_role;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "certs_public_read" ON public.certifications FOR SELECT USING (published = true);
CREATE POLICY "certs_admin_read_all" ON public.certifications FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "certs_admin_write" ON public.certifications FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_certs_updated BEFORE UPDATE ON public.certifications FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- === PARTICIPATIONS ===
CREATE TABLE public.participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  organizer TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Hackathon',
  event_date DATE,
  description TEXT DEFAULT '',
  image_url TEXT,
  file_url TEXT,
  published BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.participations TO anon, authenticated;
GRANT ALL ON public.participations TO authenticated;
GRANT ALL ON public.participations TO service_role;
ALTER TABLE public.participations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "part_public_read" ON public.participations FOR SELECT USING (published = true);
CREATE POLICY "part_admin_read_all" ON public.participations FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "part_admin_write" ON public.participations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_part_updated BEFORE UPDATE ON public.participations FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- === EDUCATION ===
CREATE TABLE public.education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  field TEXT,
  start_date DATE,
  end_date DATE,
  description TEXT DEFAULT '',
  logo_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.education TO anon, authenticated;
GRANT ALL ON public.education TO authenticated;
GRANT ALL ON public.education TO service_role;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
CREATE POLICY "edu_read" ON public.education FOR SELECT USING (true);
CREATE POLICY "edu_admin_write" ON public.education FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- === JOURNEY ===
CREATE TABLE public.journey_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  milestone_date DATE,
  icon TEXT DEFAULT 'sparkles',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.journey_milestones TO anon, authenticated;
GRANT ALL ON public.journey_milestones TO authenticated;
GRANT ALL ON public.journey_milestones TO service_role;
ALTER TABLE public.journey_milestones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "journey_read" ON public.journey_milestones FOR SELECT USING (true);
CREATE POLICY "journey_admin_write" ON public.journey_milestones FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- === EXPERIENCES ===
CREATE TABLE public.experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL,
  organization TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Ambassador',
  start_date DATE,
  end_date DATE,
  description TEXT DEFAULT '',
  logo_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.experiences TO anon, authenticated;
GRANT ALL ON public.experiences TO authenticated;
GRANT ALL ON public.experiences TO service_role;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exp_read" ON public.experiences FOR SELECT USING (true);
CREATE POLICY "exp_admin_write" ON public.experiences FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- === GALLERY ===
CREATE TABLE public.gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT,
  image_url TEXT NOT NULL,
  caption TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.gallery_items TO anon, authenticated;
GRANT ALL ON public.gallery_items TO authenticated;
GRANT ALL ON public.gallery_items TO service_role;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "gallery_read" ON public.gallery_items FOR SELECT USING (true);
CREATE POLICY "gallery_admin_write" ON public.gallery_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- === TECH STACK ===
CREATE TABLE public.tech_stack (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'code',
  category TEXT NOT NULL DEFAULT 'Language',
  orbit_ring INT NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tech_stack TO anon, authenticated;
GRANT ALL ON public.tech_stack TO authenticated;
GRANT ALL ON public.tech_stack TO service_role;
ALTER TABLE public.tech_stack ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tech_read" ON public.tech_stack FOR SELECT USING (true);
CREATE POLICY "tech_admin_write" ON public.tech_stack FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- === MANUAL STATS ===
CREATE TABLE public.stats_manual (
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  value INT NOT NULL DEFAULT 0,
  icon TEXT DEFAULT 'sparkles',
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.stats_manual TO anon, authenticated;
GRANT ALL ON public.stats_manual TO authenticated;
GRANT ALL ON public.stats_manual TO service_role;
ALTER TABLE public.stats_manual ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stats_read" ON public.stats_manual FOR SELECT USING (true);
CREATE POLICY "stats_admin_write" ON public.stats_manual FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_stats_updated BEFORE UPDATE ON public.stats_manual FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- === CONTACT MESSAGES ===
CREATE TABLE public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "contact_insert_anyone" ON public.contact_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "contact_admin_read" ON public.contact_messages FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "contact_admin_update" ON public.contact_messages FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "contact_admin_delete" ON public.contact_messages FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

-- === SETTINGS ===
CREATE TABLE public.settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_public BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.settings TO anon, authenticated;
GRANT ALL ON public.settings TO authenticated;
GRANT ALL ON public.settings TO service_role;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "settings_public_read" ON public.settings FOR SELECT USING (is_public = true);
CREATE POLICY "settings_admin_read_all" ON public.settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "settings_admin_write" ON public.settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_settings_updated BEFORE UPDATE ON public.settings FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- === SEEDS ===
INSERT INTO public.profile (name, tagline, bio, location, email_public) VALUES
('Samarth Jain',
 'AI Engineer • Microsoft Learn Student Ambassador • Generative AI Learner',
 'B.Tech Artificial Intelligence student passionate about building intelligent systems. I work at the intersection of machine learning, generative AI, and product engineering — turning ideas into deployable AI experiences.',
 'India',
 'hello@samarthjain.dev');

INSERT INTO public.social_links (platform, url, icon, sort_order) VALUES
('GitHub','https://github.com/','github',1),
('LinkedIn','https://linkedin.com/','linkedin',2),
('Instagram','https://instagram.com/','instagram',3),
('Email','mailto:hello@samarthjain.dev','mail',4);

INSERT INTO public.stats_manual (key, label, value, icon, sort_order) VALUES
('projects','Projects Built',18,'folder',1),
('certificates','Certificates',24,'award',2),
('hackathons','Hackathons',7,'trophy',3),
('coding_days','Coding Days',900,'flame',4),
('events','Events',15,'calendar',5),
('repositories','GitHub Repos',42,'github',6),
('followers','LinkedIn Followers',1200,'users',7);

INSERT INTO public.projects (title, slug, short_desc, description, problem, solution, features, tech, category, github_url, live_url, sort_order) VALUES
('Neural Notes','neural-notes','AI-powered note taking with semantic search.','Neural Notes lets you capture thoughts and query them in natural language using embeddings and RAG.','Traditional notes are hard to search once volumes grow.','Vector embeddings + a lightweight RAG pipeline that answers questions from your own notes.','["Semantic search","Voice capture","AI summaries","Tag suggestions"]'::jsonb,ARRAY['Python','FastAPI','OpenAI','Postgres','React'],'AI','https://github.com/','https://example.com',1),
('AuroraGPT','auroragpt','Personal generative-AI playground with multiple providers.','A unified chat UI over multiple LLM providers with prompt library and streaming.','Switching between providers means juggling five UIs.','One glass UI, provider-agnostic prompts, saved chains.','["Provider switch","Prompt library","Streaming","Attachments"]'::jsonb,ARRAY['React','TypeScript','Azure OpenAI','Vercel'],'AI','https://github.com/','https://example.com',2),
('IceSight','icesight','Computer-vision classifier for arctic wildlife.','Trained on public arctic wildlife imagery to identify species in-field.','Field researchers lack lightweight identification tools.','On-device TFLite classifier with 92% top-1 accuracy.','["TFLite","On-device","92% accuracy","Offline"]'::jsonb,ARRAY['Python','TensorFlow','Keras','TFLite'],'Machine Learning','https://github.com/','https://example.com',3),
('CampusPulse','campuspulse','Real-time campus event discovery.','Aggregates campus events into a live feed with personalized recommendations.','Students miss half the events on campus.','Realtime feed + interest-based ranking.','["Realtime feed","Personalization","Push","Calendar sync"]'::jsonb,ARRAY['Next.js','Supabase','Tailwind'],'Web','https://github.com/','https://example.com',4),
('AzureBot','azurebot','Enterprise chatbot on Azure OpenAI + Azure AI Search.','A retrieval-augmented chatbot deployed on Azure with SSO and audit logs.','Internal knowledge is scattered across SharePoint.','Azure AI Search + Azure OpenAI with per-user auth.','["SSO","RAG","Audit","Streaming"]'::jsonb,ARRAY['Azure','Python','FastAPI','React'],'AI','https://github.com/','https://example.com',5),
('SmartHive','smarthive','IoT dashboard for smart-home telemetry.','Ingests MQTT telemetry and visualizes it in a realtime dashboard.','No unified view of home sensors.','MQTT ingest, TimescaleDB, live charts.','["MQTT","Timescale","Live","Alerts"]'::jsonb,ARRAY['Python','MQTT','TimescaleDB','React'],'IoT','https://github.com/','https://example.com',6);

INSERT INTO public.certifications (title, organization, category, issued_on, sort_order) VALUES
('Microsoft Certified: Azure AI Fundamentals','Microsoft','Microsoft','2025-04-10',1),
('Microsoft Certified: Azure Fundamentals','Microsoft','Microsoft','2024-11-22',2),
('Google Cloud: Generative AI Fundamentals','Google','Google','2025-02-14',3),
('AWS Certified Cloud Practitioner','Amazon Web Services','AWS','2024-08-05',4),
('Oracle Cloud Infrastructure AI Foundations','Oracle','Oracle','2025-01-19',5),
('DeepLearning.AI Machine Learning Specialization','Coursera','Machine Learning','2024-09-30',6),
('Python for Data Science','IBM','Python','2024-06-11',7),
('Microsoft Learn Student Ambassador','Microsoft','Microsoft','2024-10-01',8);

INSERT INTO public.participations (title, organizer, category, event_date, description, sort_order) VALUES
('Smart India Hackathon Finalist','Government of India','Hackathon','2025-03-12','Top 5 finalist in the national round with an AI accessibility solution.',1),
('Microsoft Reactor: GenAI Workshop','Microsoft','Workshop','2025-05-04','Attended and helped facilitate a workshop on retrieval-augmented generation.',2),
('IEEE AI Seminar','IEEE','Seminar','2025-01-20','Presented a lightning talk on responsible AI.',3),
('Google I/O Extended','GDG','Event','2024-06-15','Volunteered as a campus organizer.',4),
('HackTheNorth Global','HackTheNorth','Hackathon','2024-09-14','Built a real-time translation tool for hearing-impaired users.',5),
('AWS Community Day','AWS','Event','2024-11-11','Contributed to the community day track on serverless AI.',6);

INSERT INTO public.education (institution, degree, field, start_date, end_date, description, sort_order) VALUES
('Delhi Public School','Secondary (Class X)','CBSE','2016-04-01','2020-05-30','Foundational years — first programs in Python.',1),
('Delhi Public School','Higher Secondary (Class XII)','PCM + CS','2020-06-01','2022-05-30','Computer Science with focus on data structures.',2),
('B.Tech in Artificial Intelligence','Currently pursuing','AI','2023-08-01',NULL,'Specializing in machine learning, generative AI, and applied research.',3);

INSERT INTO public.journey_milestones (title, description, milestone_date, icon, sort_order) VALUES
('Started Programming','Wrote my first Python script and never looked back.','2019-06-01','code',1),
('Learned Python','Built a foundation with automation and small tools.','2020-08-01','terminal',2),
('Built First AI Project','A sentiment classifier for tweets — my first taste of ML.','2022-05-01','sparkles',3),
('Hackathons Era','Competed in national and international hackathons.','2023-04-01','trophy',4),
('Microsoft Learn Ambassador','Joined the MLSA program to build community.','2024-10-01','microsoft',5),
('Generative AI Projects','Shipped RAG systems, agents, and multi-provider tools.','2025-02-01','brain',6),
('Campus Leadership','Leading AI clubs and study circles on campus.','2025-06-01','users',7),
('Future Goals','Applied AI research and founding an AI-first product.','2026-01-01','rocket',8);

INSERT INTO public.experiences (role, organization, type, start_date, end_date, description, sort_order) VALUES
('Microsoft Learn Student Ambassador','Microsoft','Ambassador','2024-10-01',NULL,'Community builder, workshop facilitator, and campus advocate for Azure + AI.',1),
('Campus AI Club Lead','University AI Club','Leadership','2024-08-01',NULL,'Leading weekly build sessions and study groups.',2),
('AI Research Intern','Independent','Internship','2025-05-01','2025-07-31','Worked on retrieval-augmented generation and evaluation benchmarks.',3),
('Open Source Contributor','Various','Open Source','2023-01-01',NULL,'Contributions across ML tooling, docs, and RAG frameworks.',4);

INSERT INTO public.tech_stack (name, icon, category, orbit_ring, sort_order) VALUES
('Python','python','Language',1,1),
('TensorFlow','tensorflow','ML',1,2),
('FastAPI','fastapi','Framework',1,3),
('Azure','azure','Cloud',1,4),
('React','react','Framework',2,5),
('TypeScript','typescript','Language',2,6),
('Git','git','Tools',2,7),
('GitHub','github','Tools',2,8),
('VS Code','vscode','Tools',2,9),
('Scikit-learn','scikit','ML',2,10),
('Pandas','pandas','Data',2,11),
('NumPy','numpy','Data',2,12);

INSERT INTO public.settings (key, value, is_public) VALUES
('site', '{"title":"Samarth Jain — AI Engineer","description":"Portfolio of Samarth Jain, AI Engineer and Microsoft Learn Student Ambassador building intelligent systems and generative AI experiences."}'::jsonb, true),
('theme', '{"defaultMode":"dark","primary":"#4FC3F7","secondary":"#00BCD4","accent":"#80D8FF","backgroundDark":"#081B29"}'::jsonb, true);
