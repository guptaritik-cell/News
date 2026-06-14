import { NextRequest, NextResponse } from "next/server";
import { appendNewsToSheet } from "@/lib/googleSheets";
import type { NewsTag } from "@/lib/googleSheets";

export async function POST(request: NextRequest) {
  try {
    const { items } = await request.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "items must be a non-empty array" }, { status: 400 });
    }

    const normalized = items.map((item: {
      title?: string;
      summary?: string;
      source?: string;
      url?: string;
      category?: string;
      tag?: NewsTag;
      publishedAt?: string;
    }) => ({
      title: item.title ?? "",
      summary: item.summary ?? "",
      source: item.source ?? "",
      url: item.url ?? "",
      category: item.category ?? "",
      tag: (item.tag as NewsTag) ?? "NEW",
      publishedAt: item.publishedAt ?? new Date().toISOString(),
    }));

    const saved = await appendNewsToSheet(normalized);
    return NextResponse.json({ saved: saved.length, items: saved });
  } catch (error) {
    console.error("Sheets save error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save to sheet" },
      { status: 500 }
    );
  }
}
