-- episodes: エピソード振り返りメモ
CREATE TABLE episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title VARCHAR(255),
  content TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- episode_results: エピソード分析結果
CREATE TABLE episode_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id UUID NOT NULL UNIQUE REFERENCES episodes(id) ON DELETE CASCADE,
  what_went_wrong JSONB,
  why_it_happened JSONB,
  next_steps JSONB,
  processed_by VARCHAR(20) NOT NULL DEFAULT 'gemini',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE episode_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ユーザー自身のみ" ON episodes
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "エピソードに紐づく結果" ON episode_results
  FOR ALL USING (
    episode_id IN (SELECT id FROM episodes WHERE user_id = auth.uid())
  );
