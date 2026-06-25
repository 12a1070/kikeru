-- episodes
CREATE TABLE episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title VARCHAR(255),
  situation TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- episode_results
CREATE TABLE episode_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id UUID NOT NULL UNIQUE REFERENCES episodes(id) ON DELETE CASCADE,
  analysis JSONB,
  processed_by VARCHAR(20) NOT NULL DEFAULT 'gemini',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS
ALTER TABLE episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE episode_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "episodes_user_only" ON episodes
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "episode_results_user_only" ON episode_results
  FOR ALL USING (
    episode_id IN (SELECT id FROM episodes WHERE user_id = auth.uid())
  );
