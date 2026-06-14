-- ============================================================
-- NewsAI Platform — Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. News Articles (all fetched news lives here)
CREATE TABLE IF NOT EXISTS news_articles (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  source_link  TEXT DEFAULT '',
  content      TEXT DEFAULT '',          -- full summary / body
  source       TEXT DEFAULT '',          -- publisher name e.g. TechCrunch
  category     TEXT DEFAULT '',
  tag          TEXT DEFAULT 'NEW',       -- VIRAL | TRENDING | NEW | INSIGHTFUL | RISING
  published_at TIMESTAMPTZ,
  fetched_at   TIMESTAMPTZ DEFAULT NOW(),
  status       TEXT DEFAULT 'active'     -- active | deleted
);

CREATE INDEX IF NOT EXISTS idx_news_articles_category ON news_articles(category);
CREATE INDEX IF NOT EXISTS idx_news_articles_tag      ON news_articles(tag);
CREATE INDEX IF NOT EXISTS idx_news_articles_status   ON news_articles(status);
CREATE INDEX IF NOT EXISTS idx_news_articles_fetched  ON news_articles(fetched_at DESC);

-- 2. API Keys (LLM provider keys managed from Settings)
CREATE TABLE IF NOT EXISTS api_keys (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider   TEXT NOT NULL,   -- claude | openai | gemini | groq | mistral | cohere
  key_name   TEXT NOT NULL,   -- display label e.g. "Primary Claude Key"
  key_value  TEXT NOT NULL,
  is_active  BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Platform Integrations (data-source connectors)
CREATE TABLE IF NOT EXISTS platform_integrations (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform     TEXT NOT NULL,   -- serp_api | gdelt | newsapi | guardian | nyt | bing_news
  display_name TEXT NOT NULL,
  api_key      TEXT DEFAULT '',
  endpoint     TEXT DEFAULT '',
  is_active    BOOLEAN DEFAULT FALSE,
  config       JSONB DEFAULT '{}',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Seed default platform integrations
INSERT INTO platform_integrations (platform, display_name, is_active) VALUES
  ('serp_api',  'SerpAPI',            FALSE),
  ('gdelt',     'GDELT Project',      FALSE),
  ('newsapi',   'NewsAPI.org',        FALSE),
  ('guardian',  'The Guardian API',   FALSE),
  ('nyt',       'New York Times API', FALSE),
  ('bing_news', 'Bing News Search',   FALSE)
ON CONFLICT DO NOTHING;

-- 4. System Prompts
CREATE TABLE IF NOT EXISTS system_prompts (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  section    TEXT NOT NULL,   -- fetch_news | create_post | generate_post
  prompt     TEXT NOT NULL,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed default prompts
INSERT INTO system_prompts (name, section, prompt, is_default) VALUES
  (
    'Default Fetch Prompt',
    'fetch_news',
    'You are a news intelligence AI. Your job is to generate realistic, factually plausible recent news headlines and summaries based on current trends in the given category. Each news item should feel authentic and be based on real trends, companies, and developments in that space as of your knowledge cutoff. Always return ONLY valid JSON with no markdown, no code fences, no explanation — just the raw JSON array.',
    TRUE
  ),
  (
    'Default Post Generator',
    'create_post',
    'You are an expert social media content creator who writes viral, engaging posts. You deeply understand each platform''s culture, format, and audience expectations. Always return only valid JSON.',
    TRUE
  )
ON CONFLICT DO NOTHING;

-- 5. Post Archive (all generated social posts with token cost)
CREATE TABLE IF NOT EXISTS post_archive (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform        TEXT NOT NULL,   -- twitter | linkedin | instagram | thread | newsletter
  platform_name   TEXT NOT NULL,
  content         TEXT NOT NULL,
  source_title    TEXT DEFAULT '',
  character_count INT  DEFAULT 0,
  word_count      INT  DEFAULT 0,
  tone            TEXT DEFAULT '',
  estimated_reach TEXT DEFAULT '',  -- Low | Medium | High | Viral
  input_tokens    INT  DEFAULT 0,
  output_tokens   INT  DEFAULT 0,
  cost_usd        DECIMAL(12,8) DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_archive_platform   ON post_archive(platform);
CREATE INDEX IF NOT EXISTS idx_post_archive_created_at ON post_archive(created_at DESC);

-- 6. Platform Post Settings (per-platform post-generation config)
CREATE TABLE IF NOT EXISTS platform_post_settings (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform            TEXT NOT NULL UNIQUE,   -- twitter | linkedin | instagram | newsletter
  display_name        TEXT NOT NULL,
  icon                TEXT DEFAULT '',
  color               TEXT DEFAULT '',
  system_prompt       TEXT DEFAULT '',
  word_count          INT  DEFAULT 150,
  tone                TEXT DEFAULT 'professional',
  include_hashtags    BOOLEAN DEFAULT TRUE,
  include_emoji       BOOLEAN DEFAULT FALSE,
  "references"        TEXT DEFAULT '',        -- URLs / key facts to weave in (quoted: reserved word)
  past_posts          TEXT DEFAULT '',        -- example posts for style matching
  custom_instructions TEXT DEFAULT '',
  is_active           BOOLEAN DEFAULT TRUE,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO platform_post_settings
  (platform, display_name, icon, color, system_prompt, word_count, tone, include_hashtags, include_emoji)
VALUES
  (
    'twitter', 'Twitter / X', '𝕏', 'sky',
    'You are an expert Twitter/X content creator. Write punchy, scroll-stopping tweets under 280 characters. Lead with a bold hook. Use line breaks for readability. Make every word count.',
    280, 'casual', TRUE, TRUE
  ),
  (
    'linkedin', 'LinkedIn', 'in', 'blue',
    'You are an expert LinkedIn content strategist. Write professional, insightful posts that establish thought leadership. Use storytelling, personal insights, and data points. Format with clear paragraphs and strategic line breaks.',
    250, 'professional', TRUE, FALSE
  ),
  (
    'instagram', 'Instagram', '◈', 'pink',
    'You are an expert Instagram content creator. Write visually descriptive, emotionally resonant captions. Start with a strong first line that appears before the fold. Use line breaks, storytelling, and a clear CTA. Place hashtags at the end.',
    200, 'inspirational', TRUE, TRUE
  ),
  (
    'newsletter', 'Newsletter', '✉', 'amber',
    'You are an expert newsletter writer. Write engaging, long-form content with a compelling subject line, clear sections, and actionable insights. Use a conversational but authoritative tone. Include a clear summary and key takeaways.',
    500, 'professional', FALSE, FALSE
  )
ON CONFLICT (platform) DO NOTHING;

-- ============================================================
-- Row Level Security (optional — enable if you add user auth)
-- ============================================================
-- ALTER TABLE news_articles ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE platform_integrations ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE system_prompts ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE platform_post_settings ENABLE ROW LEVEL SECURITY;
