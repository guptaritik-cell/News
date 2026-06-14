import { NextRequest, NextResponse } from "next/server";
import { getAllApiKeys, upsertApiKey, deleteApiKey, toggleApiKey } from "@/lib/supabase";

export async function GET() {
  try {
    const keys = await getAllApiKeys();
    // Mask key values — only return last 4 chars
    const masked = keys.map((k) => ({
      ...k,
      key_value: k.key_value.length > 8 ? `${"•".repeat(20)}${k.key_value.slice(-4)}` : "••••••••",
    }));
    return NextResponse.json({ keys: masked });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { provider, key_name, key_value } = body;
    if (!provider || !key_name || !key_value) {
      return NextResponse.json({ error: "provider, key_name, key_value required" }, { status: 400 });
    }
    const key = await upsertApiKey({ provider, key_name, key_value, is_active: true });
    return NextResponse.json({ key: { ...key, key_value: `${"•".repeat(20)}${key_value.slice(-4)}` } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await deleteApiKey(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { id, is_active } = await request.json();
    if (!id || typeof is_active !== "boolean") {
      return NextResponse.json({ error: "id and is_active required" }, { status: 400 });
    }
    await toggleApiKey(id, is_active);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
