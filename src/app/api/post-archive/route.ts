import { NextRequest, NextResponse } from "next/server";
import { getPostArchive, deletePostArchiveItem } from "@/lib/supabase";

// GET /api/post-archive?platform=twitter
export async function GET(request: NextRequest) {
  try {
    const platform = new URL(request.url).searchParams.get("platform") ?? undefined;
    const items = await getPostArchive(platform);
    return NextResponse.json({ items, count: items.length });
  } catch (error) {
    console.error("post-archive GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch post archive" },
      { status: 500 }
    );
  }
}

// DELETE /api/post-archive
export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    await deletePostArchiveItem(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("post-archive DELETE error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete post" },
      { status: 500 }
    );
  }
}
