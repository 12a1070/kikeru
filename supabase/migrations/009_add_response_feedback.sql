-- response_feedback
CREATE TABLE response_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  roadmap_id UUID NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
  response_id VARCHAR(20) NOT NULL,
  response_text TEXT NOT NULL,
  reaction VARCHAR(20) NOT NULL,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS
ALTER TABLE response_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "response_feedback_user_only" ON response_feedback
  FOR ALL USING (auth.uid() = user_id);
