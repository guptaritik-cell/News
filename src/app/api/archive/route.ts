import { NextRequest, NextResponse } from "next/server";
import {
  getAllNewsArticles,
  insertNewsArticles,
  deleteNewsArticle,
  getNewsArticleCount,
} from "@/lib/supabase";

// GET /api/archive?category=...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") ?? undefined;
    const countOnly = searchParams.get("count") === "1";

    if (countOnly) {
      const count = await getNewsArticleCount();
      return NextResponse.json({ count });
    }

    const items = await getAllNewsArticles(category);
    return NextResponse.json({ items, count: items.length });
  } catch (error) {
    console.error("archive GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch articles" },
      { status: 500 }
    );
  }
}

// POST /api/archive — save news articles
export async function POST(request: NextRequest) {
  try {
    const { items } = await request.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "items must be a non-empty array" }, { status: 400 });
    }

    const normalized = items.map((item: {
      title?: string;
      source_link?: string;
      url?: string;
      content?: string;
      summary?: string;
      source?: string;
      category?: string;
      tag?: string;
      published_at?: string;
      publishedAt?: string;
    }) => ({
      title: item.title ?? "",
      source_link: item.source_link ?? item.url ?? "",
      content: item.content ?? item.summary ?? "",
      source: item.source ?? "",
      category: item.category ?? "",
      tag: (item.tag ?? "NEW") as "VIRAL" | "TRENDING" | "NEW" | "INSIGHTFUL" | "RISING",
      published_at: item.published_at ?? item.publishedAt ?? new Date().toISOString(),
    }));

    const saved = await insertNewsArticles(normalized);
    return NextResponse.json({ saved: saved.length, items: saved });
  } catch (error) {
    console.error("archive POST error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save articles" },
      { status: 500 }
    );
  }
}

// DELETE /api/archive — soft delete by id
export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    await deleteNewsArticle(id);
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("archive DELETE error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete article" },
      { status: 500 }
    );
  }
}
