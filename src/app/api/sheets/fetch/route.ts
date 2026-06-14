import { NextRequest, NextResponse } from "next/server";
import { getAllNewsFromSheet, getNewsByCategory } from "@/lib/googleSheets";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    const items = category
      ? await getNewsByCategory(category)
      : await getAllNewsFromSheet();

    return NextResponse.json({ items, count: items.length });
  } catch (error) {
    console.error("Sheets fetch error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch from sheet" },
      { status: 500 }
    );
  }
}
