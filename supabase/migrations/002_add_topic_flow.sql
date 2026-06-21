-- meeting_resultsにtopic_flowカラムを追加
ALTER TABLE meeting_results ADD COLUMN topic_flow JSONB;
