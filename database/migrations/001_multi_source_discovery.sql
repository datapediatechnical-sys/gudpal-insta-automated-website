-- Gudpals multi-source discovery foundation.
-- Run once in the Neon SQL Editor. Existing published events are not deleted.

ALTER TABLE event_discoveries ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS image_url TEXT;

DO $$
DECLARE constraint_name TEXT;
BEGIN
  FOR constraint_name IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'event_discoveries'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%relevance_category%'
  LOOP
    EXECUTE format('ALTER TABLE event_discoveries DROP CONSTRAINT %I', constraint_name);
  END LOOP;
END $$;

ALTER TABLE event_discoveries
  ADD CONSTRAINT event_discoveries_relevance_category_check
  CHECK (relevance_category IN ('senior_relevant', 'likely_relevant', 'uncertain', 'other'));

CREATE TABLE IF NOT EXISTS discovery_sources (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('official_organizer', 'third_party')),
  base_url TEXT NOT NULL UNIQUE,
  listing_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  city_scope TEXT NOT NULL DEFAULT 'Delhi NCR',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  priority INTEGER NOT NULL DEFAULT 1,
  configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS discovery_sessions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','completed','failed','cancelled')),
  target_age INTEGER NOT NULL DEFAULT 50,
  location TEXT NOT NULL DEFAULT 'Delhi NCR',
  batch_size INTEGER NOT NULL DEFAULT 10,
  search_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS discovery_session_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id BIGINT NOT NULL REFERENCES discovery_sessions(id) ON DELETE CASCADE,
  discovery_id BIGINT NOT NULL REFERENCES event_discoveries(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, discovery_id)
);

CREATE TABLE IF NOT EXISTS discovery_event_sources (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  discovery_id BIGINT NOT NULL REFERENCES event_discoveries(id) ON DELETE CASCADE,
  source_id BIGINT REFERENCES discovery_sources(id) ON DELETE SET NULL,
  source_url TEXT NOT NULL,
  source_role TEXT NOT NULL DEFAULT 'discovery',
  is_official BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (discovery_id, source_url)
);

-- Small fingerprints only: preserve duplicate/rejection history without keeping old full event records.
CREATE TABLE IF NOT EXISTS event_exclusion_registry (
  fingerprint TEXT PRIMARY KEY,
  source_url TEXT,
  reason TEXT NOT NULL DEFAULT 'previous_batch',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discovery_sources_enabled ON discovery_sources(enabled, priority);
CREATE INDEX IF NOT EXISTS idx_discovery_sessions_started ON discovery_sessions(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_session_events_session ON discovery_session_events(session_id);
CREATE INDEX IF NOT EXISTS idx_event_sources_discovery ON discovery_event_sources(discovery_id);
CREATE INDEX IF NOT EXISTS idx_event_exclusion_created ON event_exclusion_registry(created_at DESC);

INSERT INTO discovery_sources (name, source_type, base_url, listing_urls, enabled, priority)
VALUES
('Pensioners & Retired Persons Association (PRPA)', 'official_organizer', 'https://www.prpa.org.in/', '["https://www.prpa.org.in/latest-updates/", "https://www.prpa.org.in/tours-and-excursions/"]', TRUE, 1),
('Retired & Senior Citizens Brotherhood (RSCB)', 'official_organizer', 'https://rscb.in/', '["https://rscb.in/Upcoming-Events.php", "https://rscb.in/Forthcoming-Tours-Programme.php"]', TRUE, 1),
('Varishth Nagrik Kesari Club', 'official_organizer', 'https://vnkc.org/', '["https://vnkc.org/"]', TRUE, 1),
('AISCCON', 'official_organizer', 'https://www.aisccon.org/', '["https://www.aisccon.org/affiliate-associations/"]', TRUE, 2),
('Association of Retired Senior IPS Officers', 'official_organizer', 'https://www.arsipso.com/', '["https://www.arsipso.com/activities"]', TRUE, 2),
('HelpAge India', 'official_organizer', 'https://www.helpageindia.org/', '["https://www.helpageindia.org/"]', TRUE, 3),
('Khyaal Club', 'official_organizer', 'https://khyaal.com/', '["https://khyaal.com/"]', TRUE, 3),
('Silver Talkies', 'official_organizer', 'https://silvertalkies.com/', '["https://silvertalkies.com/community.html"]', TRUE, 3),
('Samarth Community', 'official_organizer', 'https://samarth.community/', '["https://samarth.community/seniors/"]', TRUE, 3),
('50plusvoyagers', 'official_organizer', 'https://www.50plusvoyagers.com/', '["https://www.50plusvoyagers.com/Registration.html"]', TRUE, 4),
('Aggarwal Samaj, Tri Nagar', 'official_organizer', 'http://www.aggarwalsamajtrinagar.com/', '["http://www.aggarwalsamajtrinagar.com/main/aims"]', TRUE, 4),
('Maheshwari Samaj', 'official_organizer', 'https://www.themaheshwari.com/', '["https://www.themaheshwari.com/"]', TRUE, 4),
('Procam International', 'official_organizer', 'https://www.procam.in/', '["https://vedantadelhihalfmarathon.procam.in/"]', TRUE, 2),
('Delhi2go', 'third_party', 'https://delhi2go.in/', '["https://delhi2go.in/events/music", "https://delhi2go.in/events/wellness", "https://delhi2go.in/events/heritage"]', TRUE, 1),
('District', 'third_party', 'https://district.in/', '["https://district.in/"]', TRUE, 2)
ON CONFLICT (base_url) DO UPDATE SET
  name = EXCLUDED.name,
  listing_urls = EXCLUDED.listing_urls,
  source_type = EXCLUDED.source_type,
  updated_at = NOW();

-- Preserve fingerprints from the old temporary table, then clear old discoveries.
INSERT INTO event_exclusion_registry (fingerprint, source_url, reason)
SELECT md5(lower(regexp_replace(coalesce(title,'') || '|' || coalesce(event_date::text,'') || '|' || coalesce(city,''), '[^[:alnum:]|]+', ' ', 'g'))), source_url,
       CASE WHEN review_status = 'Rejected' THEN 'rejected' ELSE 'previous_batch' END
FROM event_discoveries
WHERE source_url IS NOT NULL
ON CONFLICT (fingerprint) DO NOTHING;

DELETE FROM event_discoveries;
