import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { insertNewsArticles, getDefaultPrompt } from "@/lib/supabase";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const DEFAULT_SYSTEM_PROMPT = `You are a news intelligence AI. Your job is to generate realistic, factually plausible recent news headlines and summaries based on current trends in the given category. Each news item should feel authentic and be based on real trends, companies, and developments in that space as of your knowledge cutoff. Always return ONLY valid JSON with no markdown, no code fences, no explanation — just the raw JSON array.`;

export async function POST(request: NextRequest) {
  try {
    const { categories, count, freshness } = await request.json();

    // Support both single category (legacy) and array of categories
    const categoryList: string[] = Array.isArray(categories)
      ? categories
      : categories
      ? [categories]
      : [];

    if (categoryList.length === 0 || !count || !freshness) {
      return NextResponse.json(
        { error: "Missing required fields: categories, count, freshness" },
        { status: 400 }
      );
    }

    // Try to load custom system prompt from DB; fall back to default
    let systemPrompt = DEFAULT_SYSTEM_PROMPT;
    try {
      const custom = await getDefaultPrompt("fetch_news");
      if (custom) systemPrompt = custom;
    } catch { /* non-fatal */ }

    const categoryStr = categoryList.join(", ");
    const perCategory = Math.ceil(count / categoryList.length);

    const userPrompt = `Generate exactly ${count} recent news items covering these categories: ${categoryStr}.
Distribute items proportionally across categories (roughly ${perCategory} per category).

Return ONLY a valid JSON array with this exact structure:
[
  {
    "title": "compelling headline, max 100 chars",
    "summary": "2-3 sentence summary, factual and specific — this is the full content",
    "source": "realistic news source name like TechCrunch, Wired, The Verge, Bloomberg, etc",
    "url": "https://realistic-placeholder-url.com/article-slug",
    "publishedAt": "ISO date string within the freshness window from today",
    "tag": "one of: VIRAL, TRENDING, NEW, INSIGHTFUL, RISING",
    "tagReason": "1 sentence why this tag applies",
    "category": "the relevant category from the list"
  }
]

Tag assignment logic:
- VIRAL = breaking/controversial, highest engagement potential (top 10%)
- TRENDING = high engagement, widely shared (next 20%)
- RISING = gaining traction, momentum building (next 20%)
- INSIGHTFUL = deep analysis, thought-provoking (next 25%)
- NEW = recent but not yet viral (remaining 25%)

Today's date: ${new Date().toISOString().split("T")[0]}
Freshness context: "${freshness}" — all items must be published within this window.

Return ONLY the JSON array. No markdown. No code fences. No explanation.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: [{ type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: userPrompt }],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "No text response from AI" }, { status: 500 });
    }

    let rawText = textBlock.text.trim().replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();
    const newsItems = JSON.parse(rawText);

    if (!Array.isArray(newsItems)) {
      return NextResponse.json({ error: "Invalid response format" }, { status: 500 });
    }

    // Auto-save all fetched items to Supabase
    let savedItems: { id: string }[] = [];
    try {
      savedItems = await insertNewsArticles(
        newsItems.map((item: {
          title?: string;
          url?: string;
          summary?: string;
          source?: string;
          category?: string;
          tag?: string;
          publishedAt?: string;
        }) => ({
          title: item.title ?? "",
          source_link: item.url ?? "",
          content: item.summary ?? "",
          source: item.source ?? "",
          category: item.category ?? "",
          tag: (item.tag ?? "NEW") as "VIRAL" | "TRENDING" | "NEW" | "INSIGHTFUL" | "RISING",
          published_at: item.publishedAt ?? new Date().toISOString(),
        }))
      );
    } catch (saveError) {
      console.warn("Auto-save to Supabase failed (non-fatal):", saveError);
    }

    // Merge the Supabase id back onto each item
    const enriched = newsItems.map((item: Record<string, unknown>, i: number) => ({
      ...item,
      id: savedItems[i]?.id ?? null,
    }));

    return NextResponse.json({ items: enriched, savedCount: savedItems.length });
  } catch (error) {
    console.error("Fetch news error:", error);
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Failed to parse AI response as JSON" }, { status: 500 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
