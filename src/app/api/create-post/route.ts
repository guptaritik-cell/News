import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are an expert social media copywriter and content strategist. You craft platform-native posts that feel authentic, get high engagement, and perfectly match the platform's format and culture. You understand character limits, hashtag strategy, and tone for each platform deeply. Always return ONLY valid JSON with no markdown, no code fences, no explanation.`;

const PLATFORM_GUIDES = {
  twitter: {
    name: "Twitter/X",
    limit: 280,
    guide: "Punchy, conversational, max 280 chars. Hooks in first 8 words. 1-2 hashtags max. Can use thread (1/n) format for complex topics.",
  },
  linkedin: {
    name: "LinkedIn",
    limit: 3000,
    guide: "Professional yet personal. Start with a hook line. Use line breaks for readability. 3-5 relevant hashtags at end. Tell a story or share insight. 150-300 words is ideal.",
  },
  instagram: {
    name: "Instagram",
    limit: 2200,
    guide: "Engaging caption with strong opening line. Emojis to break up text. 5-15 relevant hashtags. Call to action at the end. Can be longer and storytelling.",
  },
  thread: {
    name: "X Thread",
    limit: 280,
    guide: "Series of connected tweets (1/5 format). Hook tweet first, then expand. Each tweet standalone but connected. Build to a conclusion. 5-7 tweets ideal.",
  },
};

const TONE_GUIDES = {
  professional: "Authoritative, data-driven, formal but approachable. Use industry terminology.",
  casual: "Conversational, friendly, like talking to a knowledgeable friend. Use contractions.",
  witty: "Clever wordplay, light humor, memorable phrasing. Surprising angles.",
  educational: "Teach something concrete. Use numbers, facts, frameworks. 'Here's what you need to know.'",
  inspirational: "Motivational, forward-looking, emotional resonance. Make people feel something.",
};

export async function POST(request: NextRequest) {
  try {
    const { platform, tone, newsContext, includeHashtags, includeEmojis, variants } =
      await request.json();

    if (!platform || !tone || !newsContext) {
      return NextResponse.json(
        { error: "Missing required fields: platform, tone, newsContext" },
        { status: 400 }
      );
    }

    const platformGuide = PLATFORM_GUIDES[platform as keyof typeof PLATFORM_GUIDES];
    const toneGuide = TONE_GUIDES[tone as keyof typeof TONE_GUIDES];
    const variantCount = variants || 3;

    const userPrompt = `Create ${variantCount} unique social media post variants based on this news content:

NEWS CONTEXT:
${newsContext}

PLATFORM: ${platformGuide.name}
Platform guide: ${platformGuide.guide}
Character limit: ${platformGuide.limit} chars

TONE: ${tone}
Tone guide: ${toneGuide}

PREFERENCES:
- Include hashtags: ${includeHashtags ? "Yes" : "No"}
- Include emojis: ${includeEmojis ? "Yes, use them naturally" : "No emojis"}

Return ONLY a valid JSON array with exactly ${variantCount} objects:
[
  {
    "variant": 1,
    "label": "short label for this variant approach (e.g. 'Data Hook', 'Story Lead', 'Question Open')",
    "content": "the full post content ready to copy-paste",
    "hashtags": ["tag1", "tag2"] or [],
    "characterCount": <integer character count of content only>,
    "engagementAngle": "1 sentence on why this variant works and what engagement it targets",
    "isWithinLimit": <boolean>
  }
]

Make each variant genuinely different — different opening hook, different angle, different structure. Not just minor word changes.
Return ONLY the JSON array. No markdown. No code fences. No explanation.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: userPrompt }],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "No text response from AI" }, { status: 500 });
    }

    let rawText = textBlock.text.trim();
    rawText = rawText.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

    const posts = JSON.parse(rawText);

    if (!Array.isArray(posts)) {
      return NextResponse.json({ error: "Invalid response format" }, { status: 500 });
    }

    return NextResponse.json({
      posts,
      platform: platformGuide.name,
      characterLimit: platformGuide.limit,
    });
  } catch (error) {
    console.error("Create post error:", error);
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Failed to parse AI response as JSON" }, { status: 500 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
