import { NextResponse } from "next/server";
import { testConnection } from "@/lib/googleSheets";

export async function GET() {
  try {
    const result = await testConnection();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Connection failed" },
      { status: 500 }
    );
  }
}
