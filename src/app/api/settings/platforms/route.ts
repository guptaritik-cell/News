import { NextRequest, NextResponse } from "next/server";
import { getAllPlatforms, updatePlatform } from "@/lib/supabase";

export async function GET() {
  try {
    const platforms = await getAllPlatforms();
    // Mask api_key
    const masked = platforms.map((p) => ({
      ...p,
      api_key: p.api_key && p.api_key.length > 4
        ? `${"•".repeat(16)}${p.api_key.slice(-4)}`
        : p.api_key,
    }));
    return NextResponse.json({ platforms: masked });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { id, api_key, endpoint, is_active, config } = await request.json();
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await updatePlatform(id, { api_key, endpoint, is_active, config });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
