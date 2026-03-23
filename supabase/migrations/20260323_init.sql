-- GitDigest schema

-- Users profile (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  github_username TEXT,
  github_access_token TEXT,
  trial_ends_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '14 days'),
  subscribed_at TIMESTAMPTZ,
  plan TEXT DEFAULT 'trial' CHECK (plan IN ('trial', 'starter', 'pro', 'expired')),
  digest_email TEXT,
  digest_time TEXT DEFAULT '08:00',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Service role can do anything on profiles" ON public.profiles
  USING (true)
  WITH CHECK (true);

-- Tracked repos
CREATE TABLE IF NOT EXISTS public.tracked_repos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  repo_full_name TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  repo_owner TEXT NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, repo_full_name)
);

ALTER TABLE public.tracked_repos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own tracked repos" ON public.tracked_repos
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Service role can do anything on tracked_repos" ON public.tracked_repos
  USING (true)
  WITH CHECK (true);

-- Digests
CREATE TABLE IF NOT EXISTS public.digests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  bullets JSONB DEFAULT '[]'::jsonb,
  raw_activity JSONB DEFAULT '{}'::jsonb,
  commit_count INTEGER DEFAULT 0,
  pr_count INTEGER DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  email_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

ALTER TABLE public.digests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own digests" ON public.digests
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role can do anything on digests" ON public.digests
  USING (true)
  WITH CHECK (true);

-- Function to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, digest_email)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
