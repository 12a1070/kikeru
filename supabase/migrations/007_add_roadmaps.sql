-- roadmaps
CREATE TABLE roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  episode_id UUID NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- roadmap_results
CREATE TABLE roadmap_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL UNIQUE REFERENCES roadmaps(id) ON DELETE CASCADE,
  intent_analysis TEXT,
  pattern_a JSONB,
  pattern_c JSONB,
  score INTEGER,
  score_diff_points JSONB,
  selected_response_id VARCHAR(20),
  processed_by VARCHAR(20) NOT NULL DEFAULT 'gemini',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS
ALTER TABLE roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE roadmap_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "roadmaps_user_only" ON roadmaps
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "roadmap_results_user_only" ON roadmap_results
  FOR ALL USING (
    roadmap_id IN (SELECT id FROM roadmaps WHERE user_id = auth.uid())
  );
