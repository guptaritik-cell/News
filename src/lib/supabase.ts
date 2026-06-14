import { createClient } from "@supabase/supabase-js";
import * as https from "node:https";
import * as http from "node:http";

const SUPABASE_URL = "https://yhihjfjmwtttuhkxppzm.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InloaWhqZmptd3R0dHVoa3hwcHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEzNTU5OTAsImV4cCI6MjA5NjkzMTk5MH0.dckO_mAMIQ3_8o3YVIXi5BKGDqLYiZTneKhclBVa6xs";
const SUPABASE_SERVICE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InloaWhqZmptd3R0dHVoa3hwcHptIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTM1NTk5MCwiZXhwIjoyMDk2OTMxOTkwfQ.Yc4RjbJWxoifS974jrQPgM-6YpV_nlZ7zFvEZY6V3vs";

/** Anon client — safe to use in browser / client components */
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Fetch implementation built on Node.js's native https/http modules.
 *
 * Next.js patches globalThis.fetch in API routes to add caching
 * instrumentation. That patched fetch causes every Supabase request to time
 * out with "TypeError: fetch failed" (~7.5 s) regardless of what cache option
 * is set. Using node:https/http directly bypasses the patch entirely and
 * restores normal behaviour.
 */
const nodeFetch = (
  url: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> =>
  new Promise((resolve, reject) => {
    const href =
      url instanceof URL
        ? url.href
        : typeof url === "string"
        ? url
        : (url as Request).url;

    const u = new URL(href);
    const isHttps = u.protocol === "https:";

    // Flatten whatever Headers shape is provided into a plain object
    const headers: Record<string, string> = {};
    if (init.headers) {
      if (init.headers instanceof Headers) {
        (init.headers as Headers).forEach((v: string, k: string) => {
          headers[k] = v;
        });
      } else if (Array.isArray(init.headers)) {
        for (const [k, v] of init.headers as [string, string][]) {
          headers[k] = v;
        }
      } else {
        Object.assign(headers, init.headers as Record<string, string>);
      }
    }

    const bodyStr = init.body != null ? String(init.body) : undefined;
    if (bodyStr) {
      headers["content-length"] = Buffer.byteLength(bodyStr).toString();
    }

    const req = (isHttps ? https : http).request(
      {
        hostname: u.hostname,
        port: u.port ? Number(u.port) : isHttps ? 443 : 80,
        path: u.pathname + u.search,
        method: (init.method ?? "GET").toUpperCase(),
        headers,
        // Zscaler and other corporate SSL-inspection proxies present their own
        // certificate which Node.js doesn't trust by default, causing
        // "unable to get local issuer certificate". Safe to disable in dev
        // since we're connecting to Supabase (our own backend), not arbitrary hosts.
        rejectUnauthorized: false,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          const resHeaders = new Headers();
          for (const [k, v] of Object.entries(res.headers)) {
            if (v) resHeaders.set(k, Array.isArray(v) ? v.join(", ") : v);
          }
          resolve(
            new Response(text, {
              status: res.statusCode ?? 200,
              headers: resHeaders,
            })
          );
        });
        res.on("error", reject);
      }
    );

    req.on("error", reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });

/** Service-role client — server-side only (API routes) */
export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
  global: { fetch: nodeFetch as typeof globalThis.fetch },
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type NewsTag = "VIRAL" | "TRENDING" | "NEW" | "INSIGHTFUL" | "RISING";

export interface NewsArticle {
  id: string;
  title: string;
  source_link: string;
  content: string;
  source: string;
  category: string;
  tag: NewsTag;
  published_at: string;
  fetched_at: string;
  status: "active" | "deleted";
}

export interface ApiKeyRow {
  id: string;
  provider: string;
  key_name: string;
  key_value: string;
  is_active: boolean;
  created_at: string;
}

export interface PlatformIntegration {
  id: string;
  platform: string;
  display_name: string;
  api_key: string;
  endpoint: string;
  is_active: boolean;
  config: Record<string, unknown>;
  created_at: string;
}

export interface SystemPrompt {
  id: string;
  name: string;
  section: string;
  prompt: string;
  is_default: boolean;
  created_at: string;
}

// ─── News Articles ─────────────────────────────────────────────────────────

export async function insertNewsArticles(
  items: Omit<NewsArticle, "id" | "fetched_at" | "status">[]
): Promise<NewsArticle[]> {
  const { data, error } = await supabaseAdmin
    .from("news_articles")
    .insert(items.map((i) => ({ ...i, status: "active" })))
    .select();
  if (error) throw new Error(error.message);
  return data as NewsArticle[];
}

export async function getAllNewsArticles(category?: string): Promise<NewsArticle[]> {
  let query = supabaseAdmin
    .from("news_articles")
    .select("*")
    .eq("status", "active")
    .order("fetched_at", { ascending: false });

  if (category) query = query.ilike("category", category);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as NewsArticle[];
}

export async function deleteNewsArticle(id: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("news_articles")
    .update({ status: "deleted" })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getNewsArticleCount(): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from("news_articles")
    .select("id", { count: "exact", head: true })
    .eq("status", "active");
  if (error) return 0;
  return count ?? 0;
}

// ─── API Keys ─────────────────────────────────────────────────────────────────

export async function getAllApiKeys(): Promise<ApiKeyRow[]> {
  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ApiKeyRow[];
}

export async function upsertApiKey(
  row: Omit<ApiKeyRow, "id" | "created_at">
): Promise<ApiKeyRow> {
  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .insert(row)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ApiKeyRow;
}

export async function deleteApiKey(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from("api_keys").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function toggleApiKey(id: string, is_active: boolean): Promise<void> {
  const { error } = await supabaseAdmin
    .from("api_keys")
    .update({ is_active })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

// ─── Platform Integrations ────────────────────────────────────────────────────

export async function getAllPlatforms(): Promise<PlatformIntegration[]> {
  const { data, error } = await supabaseAdmin
    .from("platform_integrations")
    .select("*")
    .order("display_name");
  if (error) throw new Error(error.message);
  return (data ?? []) as PlatformIntegration[];
}

export async function updatePlatform(
  id: string,
  updates: Partial<Pick<PlatformIntegration, "api_key" | "endpoint" | "is_active" | "config">>
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("platform_integrations")
    .update(updates)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

// ─── System Prompts ───────────────────────────────────────────────────────────

export async function getAllPrompts(): Promise<SystemPrompt[]> {
  const { data, error } = await supabaseAdmin
    .from("system_prompts")
    .select("*")
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as SystemPrompt[];
}

export async function upsertPrompt(
  row: Omit<SystemPrompt, "id" | "created_at">
): Promise<SystemPrompt> {
  const { data, error } = await supabaseAdmin
    .from("system_prompts")
    .insert(row)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as SystemPrompt;
}

export async function updatePrompt(id: string, updates: Partial<Pick<SystemPrompt, "name" | "prompt" | "is_default">>): Promise<void> {
  const { error } = await supabaseAdmin.from("system_prompts").update(updates).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deletePrompt(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from("system_prompts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getDefaultPrompt(section: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("system_prompts")
    .select("prompt")
    .eq("section", section)
    .eq("is_default", true)
    .single();
  return (data as { prompt: string } | null)?.prompt ?? null;
}

// ─── Post Archive ─────────────────────────────────────────────────────────────

export interface PostArchiveItem {
  id: string;
  platform: string;          // twitter | linkedin | instagram | thread | newsletter
  platform_name: string;
  content: string;
  source_title: string;
  character_count: number;
  word_count: number;
  tone: string;
  estimated_reach: string;   // Low | Medium | High | Viral
  input_tokens: number;
  output_tokens: number;
  cost_usd: number;
  created_at: string;
}

export async function savePostsToArchive(
  posts: Omit<PostArchiveItem, "id" | "created_at">[]
): Promise<PostArchiveItem[]> {
  const { data, error } = await supabaseAdmin
    .from("post_archive")
    .insert(posts)
    .select();
  if (error) throw new Error(error.message);
  return (data ?? []) as PostArchiveItem[];
}

export async function getPostArchive(platform?: string): Promise<PostArchiveItem[]> {
  let query = supabaseAdmin
    .from("post_archive")
    .select("*")
    .order("created_at", { ascending: false });
  if (platform) query = query.eq("platform", platform);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as PostArchiveItem[];
}

export async function deletePostArchiveItem(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from("post_archive").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ─── Platform Post Settings ───────────────────────────────────────────────────

export interface PlatformPostSettings {
  id: string;
  platform: string;          // twitter | linkedin | instagram | newsletter
  display_name: string;
  icon: string;
  color: string;
  system_prompt: string;
  word_count: number;
  tone: string;              // professional | casual | witty | urgent | inspirational
  include_hashtags: boolean;
  include_emoji: boolean;
  references: string;        // free-text: URLs / key facts to weave in
  past_posts: string;        // example posts for few-shot style reference
  custom_instructions: string;
  is_active: boolean;
  created_at: string;
}

const DEFAULT_PLATFORM_SETTINGS: Omit<PlatformPostSettings, "id" | "created_at">[] = [
  {
    platform: "twitter",
    display_name: "Twitter / X",
    icon: "𝕏",
    color: "sky",
    system_prompt:
      "You are an expert Twitter/X content creator. Write punchy, scroll-stopping tweets under 280 characters. Lead with a bold hook. Use line breaks for readability. Make every word count.",
    word_count: 280,
    tone: "casual",
    include_hashtags: true,
    include_emoji: true,
    references: "",
    past_posts: "",
    custom_instructions: "",
    is_active: true,
  },
  {
    platform: "linkedin",
    display_name: "LinkedIn",
    icon: "in",
    color: "blue",
    system_prompt:
      "You are an expert LinkedIn content strategist. Write professional, insightful posts that establish thought leadership. Use storytelling, personal insights, and data points. Format with clear paragraphs and strategic line breaks.",
    word_count: 250,
    tone: "professional",
    include_hashtags: true,
    include_emoji: false,
    references: "",
    past_posts: "",
    custom_instructions: "",
    is_active: true,
  },
  {
    platform: "instagram",
    display_name: "Instagram",
    icon: "🅾",
    color: "pink",
    system_prompt:
      "You are an expert Instagram content creator. Write visually descriptive, emotionally resonant captions. Start with a strong first line that appears before 'more'. Use line breaks, storytelling, and a clear CTA. Place hashtags at the end.",
    word_count: 200,
    tone: "inspirational",
    include_hashtags: true,
    include_emoji: true,
    references: "",
    past_posts: "",
    custom_instructions: "",
    is_active: true,
  },
  {
    platform: "newsletter",
    display_name: "Newsletter",
    icon: "✉️",
    color: "amber",
    system_prompt:
      "You are an expert newsletter writer. Write engaging, long-form content with a compelling subject line, clear sections, and actionable insights. Use a conversational but authoritative tone. Include a clear summary and key takeaways.",
    word_count: 500,
    tone: "professional",
    include_hashtags: false,
    include_emoji: false,
    references: "",
    past_posts: "",
    custom_instructions: "",
    is_active: true,
  },
];

export async function getAllPlatformPostSettings(): Promise<PlatformPostSettings[]> {
  const { data, error } = await supabaseAdmin
    .from("platform_post_settings")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);

  // Auto-seed defaults if table is empty
  if (!data || data.length === 0) {
    const { data: seeded, error: seedErr } = await supabaseAdmin
      .from("platform_post_settings")
      .insert(DEFAULT_PLATFORM_SETTINGS)
      .select();
    if (seedErr) throw new Error(seedErr.message);
    return (seeded ?? []) as PlatformPostSettings[];
  }

  return data as PlatformPostSettings[];
}

export async function getPlatformPostSettings(platform: string): Promise<PlatformPostSettings | null> {
  const { data, error } = await supabaseAdmin
    .from("platform_post_settings")
    .select("*")
    .eq("platform", platform)
    .single();
  if (error) return null;
  return data as PlatformPostSettings;
}

export async function updatePlatformPostSettings(
  id: string,
  updates: Partial<Omit<PlatformPostSettings, "id" | "created_at">>
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("platform_post_settings")
    .update(updates)
    .eq("id", id);
  if (error) throw new Error(error.message);
}
