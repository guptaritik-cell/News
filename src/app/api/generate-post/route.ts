import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { getPlatformPostSettings, savePostsToArchive } from "@/lib/supabase";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// claude-sonnet-4-6 pricing (per million tokens)
const INPUT_COST_PER_M  = 3.00;
const OUTPUT_COST_PER_M = 15.00;

const PLATFORM_LIMITS: Record<string, number> = {
  twitter:    280,
  linkedin:   3000,
  instagram:  2200,
  thread:     500,
  newsletter: 5000,
};

const PLATFORM_NAMES: Record<string, string> = {
  twitter:    "Twitter/X",
  linkedin:   "LinkedIn",
  instagram:  "Instagram",
  thread:     "Thread",
  newsletter: "Newsletter",
};

export async function POST(request: NextRequest) {
  try {
    const {
      title,
      summary,
      platforms,
      tone: globalTone,
      includeHashtags: globalHashtags,
      includeEmoji: globalEmoji,
      wordCount: globalWordCount,
      customInstructions: globalCustom,
    } = await request.json();

    if (!title || !platforms?.length) {
      return NextResponse.json({ error: "title and platforms are required" }, { status: 400 });
    }

    // ── Per-platform settings from DB ─────────────────────────────────────────
    const platformSettingsList = await Promise.all(
      (platforms as string[]).map((p) => getPlatformPostSettings(p).catch(() => null))
    );

    // ── Per-platform instruction blocks ──────────────────────────────────────
    const platformBlocks = (platforms as string[]).map((p, i) => {
      const ps = platformSettingsList[i];
      const name        = PLATFORM_NAMES[p] ?? p;
      const tone        = ps?.tone             ?? globalTone       ?? "professional";
      const wordCount   = ps?.word_count       ?? globalWordCount  ?? 150;
      const useHashtags = ps?.include_hashtags ?? globalHashtags   ?? false;
      const useEmoji    = ps?.include_emoji    ?? globalEmoji      ?? false;
      const customInstr = [ps?.custom_instructions, globalCustom].filter(Boolean).join("\n").trim();
      const refs        = (ps as Record<string, unknown> | null)?.["references"] as string | undefined;
      const pastPosts   = ps?.past_posts?.trim();

      const lines = [
        `### ${name} (key: ${p})`,
        `Tone: ${tone}`,
        `Target length: ${wordCount} ${p === "twitter" || p === "thread" ? "characters" : "words"}`,
        useHashtags ? "Include 3–5 relevant hashtags." : "No hashtags.",
        useEmoji    ? "Use emojis naturally."           : "No emojis.",
      ];
      if (customInstr) lines.push(`Custom instructions: ${customInstr}`);
      if (refs)        lines.push(`References to weave in:\n${refs}`);
      if (pastPosts)   lines.push(`Style examples (match this voice):\n${pastPosts}`);
      return lines.join("\n");
    });

    const firstPs     = platformSettingsList[0];
    const systemText  =
      firstPs?.system_prompt?.trim() ||
      "You are an expert social media content creator who writes viral, engaging posts. You deeply understand each platform's culture, format, and audience expectations. Always return only valid JSON.";

    const userPrompt = `Based on this news article:
Title: ${title}
Summary: ${summary || "No summary provided."}

Create one post for EACH platform below. Follow every instruction exactly.

${platformBlocks.join("\n\n")}

Return ONLY a valid JSON array — one object per platform, same order:
[
  {
    "platform": "exact key (twitter|linkedin|instagram|thread|newsletter)",
    "platformName": "display name",
    "content": "full post content ready to copy-paste",
    "characterCount": <integer>,
    "wordCount": <integer>,
    "estimatedReach": "Low|Medium|High|Viral",
    "reachReason": "one sentence"
  }
]

Hard rules:
- twitter:    ≤ 280 characters, punchy hook
- linkedin:   storytelling, line breaks between paragraphs
- instagram:  strong opener before the fold, hashtags at end
- thread:     ≤ 500 chars, conversational, thread-style
- newsletter: subject line as first line, structured sections

Return ONLY the JSON array. No markdown. No code fences.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      system: [{ type: "text", text: systemText, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: userPrompt }],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "No response from AI" }, { status: 500 });
    }

    let raw = textBlock.text.trim().replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();
    const posts = JSON.parse(raw) as Array<{
      platform: string;
      platformName: string;
      content: string;
      characterCount: number;
      wordCount: number;
      estimatedReach: string;
      reachReason: string;
    }>;

    // ── Cost calculation ──────────────────────────────────────────────────────
    const inputTokens  = response.usage?.input_tokens  ?? 0;
    const outputTokens = response.usage?.output_tokens ?? 0;
    const totalCostUsd = (inputTokens / 1_000_000) * INPUT_COST_PER_M
                       + (outputTokens / 1_000_000) * OUTPUT_COST_PER_M;
    // Split cost evenly across platforms
    const costPerPost  = posts.length > 0 ? totalCostUsd / posts.length : 0;

    // ── Enrich with character limits ──────────────────────────────────────────
    const enriched = posts.map((p) => ({
      ...p,
      characterLimit: PLATFORM_LIMITS[p.platform] ?? 5000,
      isOverLimit:    p.characterCount > (PLATFORM_LIMITS[p.platform] ?? 5000),
      costUsd:        costPerPost,
      inputTokens,
      outputTokens,
    }));

    // ── Save to post_archive (non-fatal) ──────────────────────────────────────
    try {
      const toneUsed = (platforms as string[]).map((p, i) =>
        platformSettingsList[i]?.tone ?? globalTone ?? "professional"
      );
      await savePostsToArchive(
        enriched.map((p, i) => ({
          platform:        p.platform,
          platform_name:   p.platformName,
          content:         p.content,
          source_title:    title,
          character_count: p.characterCount,
          word_count:      p.wordCount,
          tone:            toneUsed[i] ?? "professional",
          estimated_reach: p.estimatedReach,
          input_tokens:    Math.round(inputTokens / posts.length),
          output_tokens:   Math.round(outputTokens / posts.length),
          cost_usd:        costPerPost,
        }))
      );
    } catch (saveErr) {
      console.warn("post-archive save failed (non-fatal):", saveErr);
    }

    return NextResponse.json({
      posts: enriched,
      usage: { inputTokens, outputTokens, totalCostUsd },
    });
  } catch (err) {
    console.error("generate-post error:", err);
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "Failed to parse AI response" }, { status: 500 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
