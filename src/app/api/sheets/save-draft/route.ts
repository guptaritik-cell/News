import { NextRequest, NextResponse } from "next/server";
import { initSheetsClient, ensureSheetHeader } from "@/lib/googleSheets";
import { v4 as uuidv4 } from "uuid";

const DRAFT_SHEET = "Drafts";
const DRAFT_HEADER = ["ID", "Platform", "Content", "SourceTitle", "Tone", "CreatedAt", "Status"];

async function ensureDraftSheet() {
  const sheets = initSheetsClient();
  // Check if Drafts tab exists
  const meta = await sheets.spreadsheets.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID!,
  });
  const exists = meta.data.sheets?.some((s) => s.properties?.title === DRAFT_SHEET);
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: process.env.GOOGLE_SHEET_ID!,
      requestBody: {
        requests: [{ addSheet: { properties: { title: DRAFT_SHEET } } }],
      },
    });
    // Write header
    await sheets.spreadsheets.values.update({
      spreadsheetId: process.env.GOOGLE_SHEET_ID!,
      range: `${DRAFT_SHEET}!A1:G1`,
      valueInputOption: "RAW",
      requestBody: { values: [DRAFT_HEADER] },
    });
  } else {
    // Ensure header row exists
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEET_ID!,
      range: `${DRAFT_SHEET}!A1:G1`,
    });
    if (!res.data.values || res.data.values.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId: process.env.GOOGLE_SHEET_ID!,
        range: `${DRAFT_SHEET}!A1:G1`,
        valueInputOption: "RAW",
        requestBody: { values: [DRAFT_HEADER] },
      });
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const { platform, content, sourceTitle, tone } = await request.json();
    if (!platform || !content) {
      return NextResponse.json({ error: "platform and content are required" }, { status: 400 });
    }
    const sheets = initSheetsClient();
    await ensureDraftSheet();
    await ensureSheetHeader();

    const row = [
      uuidv4(),
      platform,
      content,
      sourceTitle ?? "",
      tone ?? "",
      new Date().toISOString(),
      "draft",
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId: process.env.GOOGLE_SHEET_ID!,
      range: `${DRAFT_SHEET}!A:G`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [row] },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("save-draft error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save draft" },
      { status: 500 }
    );
  }
}
