import { NextRequest, NextResponse } from "next/server";
import { deleteNewsRow } from "@/lib/googleSheets";

export async function DELETE(request: NextRequest) {
  try {
    const { rowIndex } = await request.json();

    if (typeof rowIndex !== "number" || rowIndex < 2) {
      return NextResponse.json({ error: "rowIndex must be a number >= 2" }, { status: 400 });
    }

    await deleteNewsRow(rowIndex);
    return NextResponse.json({ ok: true, rowIndex });
  } catch (error) {
    console.error("Sheets delete error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete row" },
      { status: 500 }
    );
  }
}
