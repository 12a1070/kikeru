-- meetings
CREATE TABLE meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title VARCHAR(255),
  transcript TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- memos
CREATE TABLE memos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- meeting_results
CREATE TABLE meeting_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL UNIQUE REFERENCES meetings(id) ON DELETE CASCADE,
  question_answers JSONB,
  summary JSONB,
  next_actions JSONB,
  processed_by VARCHAR(20) NOT NULL DEFAULT 'gemini',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS（Row Level Security）: 本人のデータのみアクセス可
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE memos ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ユーザー自身のみ" ON meetings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "会議に紐づくメモ" ON memos
  FOR ALL USING (
    meeting_id IN (SELECT id FROM meetings WHERE user_id = auth.uid())
  );

CREATE POLICY "会議に紐づく結果" ON meeting_results
  FOR ALL USING (
    meeting_id IN (SELECT id FROM meetings WHERE user_id = auth.uid())
  );
