ALTER TABLE episodes
  ADD COLUMN source_type VARCHAR(20) NOT NULL DEFAULT 'manual';
