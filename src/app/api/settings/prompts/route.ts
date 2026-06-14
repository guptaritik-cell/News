import { NextRequest, NextResponse } from "next/server";
import { getAllPrompts, upsertPrompt, updatePrompt, deletePrompt } from "@/lib/supabase";

export async function GET() {
  try {
    const prompts = await getAllPrompts();
    return NextResponse.json({ prompts });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, section, prompt, is_default } = await request.json();
    if (!name || !section || !prompt) {
      return NextResponse.json({ error: "name, section, prompt required" }, { status: 400 });
    }
    const created = await upsertPrompt({ name, section, prompt, is_default: is_default ?? false });
    return NextResponse.json({ prompt: created });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { id, name, prompt, is_default } = await request.json();
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await updatePrompt(id, { name, prompt, is_default });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await deletePrompt(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
