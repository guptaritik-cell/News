import { NextRequest, NextResponse } from "next/server";
import {
  getAllPlatformPostSettings,
  updatePlatformPostSettings,
} from "@/lib/supabase";

// GET /api/settings/platform-post-settings
export async function GET() {
  try {
    const settings = await getAllPlatformPostSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("platform-post-settings GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load settings" },
      { status: 500 }
    );
  }
}

// PATCH /api/settings/platform-post-settings — update one platform's settings
export async function PATCH(request: NextRequest) {
  try {
    const { id, ...updates } = await request.json();
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    await updatePlatformPostSettings(id, updates);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("platform-post-settings PATCH error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update settings" },
      { status: 500 }
    );
  }
}
