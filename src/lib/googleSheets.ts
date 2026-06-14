import { google } from "googleapis";
import { v4 as uuidv4 } from "uuid";

export type NewsTag = "VIRAL" | "TRENDING" | "NEW" | "INSIGHTFUL" | "RISING";
export type NewsStatus = "saved" | "archived" | "deleted";

export interface SheetNewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  category: string;
  tag: NewsTag;
  publishedAt: string;
  fetchedAt: string;
  status: NewsStatus;
  rowIndex?: number; // 1-based sheet row (including header), only set on reads
}

// Column order: A=ID, B=Title, C=Summary, D=Source, E=URL, F=Category, G=Tag, H=PublishedAt, I=FetchedAt, J=Status
function rowToItem(row: string[], rowIndex: number): SheetNewsItem {
  return {
    id: row[0] || "",
    title: row[1] || "",
    summary: row[2] || "",
    source: row[3] || "",
    url: row[4] || "",
    category: row[5] || "",
    tag: (row[6] as NewsTag) || "NEW",
    publishedAt: row[7] || "",
    fetchedAt: row[8] || "",
    status: (row[9] as NewsStatus) || "saved",
    rowIndex,
  };
}

function itemToRow(item: Omit<SheetNewsItem, "rowIndex">): string[] {
  return [
    item.id,
    item.title,
    item.summary,
    item.source,
    item.url,
    item.category,
    item.tag,
    item.publishedAt,
    item.fetchedAt,
    item.status,
  ];
}

export function initSheetsClient() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!email || !rawKey) {
    throw new Error("Missing GOOGLE_SERVICE_ACCOUNT_EMAIL or GOOGLE_PRIVATE_KEY env vars");
  }

  // Support both escaped \\n (from .env files) and real newlines
  const privateKey = rawKey.replace(/\\n/g, "\n");

  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: email, private_key: privateKey },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  return google.sheets({ version: "v4", auth });
}

const SHEET_ID = process.env.GOOGLE_SHEET_ID!;
const SHEET_NAME = "News"; // tab name inside the spreadsheet
const HEADER_ROW = ["ID", "Title", "Summary", "Source", "URL", "Category", "Tag", "PublishedAt", "FetchedAt", "Status"];

export async function ensureSheetHeader() {
  const sheets = initSheetsClient();
  const range = `${SHEET_NAME}!A1:J1`;
  const res = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range });
  if (!res.data.values || res.data.values.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range,
      valueInputOption: "RAW",
      requestBody: { values: [HEADER_ROW] },
    });
  }
}

export async function appendNewsToSheet(
  items: Array<{
    title: string;
    summary: string;
    source: string;
    url: string;
    category: string;
    tag: NewsTag;
    publishedAt: string;
  }>
): Promise<SheetNewsItem[]> {
  const sheets = initSheetsClient();
  await ensureSheetHeader();

  const now = new Date().toISOString();
  const newItems: SheetNewsItem[] = items.map((item) => ({
    id: uuidv4(),
    title: item.title,
    summary: item.summary,
    source: item.source,
    url: item.url,
    category: item.category,
    tag: item.tag,
    publishedAt: item.publishedAt,
    fetchedAt: now,
    status: "saved",
  }));

  const rows = newItems.map(itemToRow);

  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_NAME}!A:J`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: rows },
  });

  return newItems;
}

async function getAllRows(): Promise<{ values: string[][]; startRow: number }> {
  const sheets = initSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_NAME}!A:J`,
  });
  const values = (res.data.values || []) as string[][];
  // row 0 is header, data starts at row 1 (sheet row 2 = index 1+1)
  return { values, startRow: 2 };
}

export async function getAllNewsFromSheet(): Promise<SheetNewsItem[]> {
  const { values } = await getAllRows();
  if (values.length <= 1) return []; // only header or empty
  return values
    .slice(1) // skip header
    .map((row, i) => rowToItem(row, i + 2)) // rowIndex is 1-based sheet row
    .filter((item) => item.status !== "deleted" && item.id);
}

export async function getNewsByCategory(category: string): Promise<SheetNewsItem[]> {
  const all = await getAllNewsFromSheet();
  return all.filter((item) => item.category.toLowerCase() === category.toLowerCase());
}

export async function updateNewsRow(
  rowIndex: number,
  updates: Partial<Omit<SheetNewsItem, "rowIndex" | "id">>
): Promise<void> {
  const sheets = initSheetsClient();
  // We update only the changed columns — easiest to read the row first, merge, then write
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_NAME}!A${rowIndex}:J${rowIndex}`,
  });
  const existing = ((res.data.values || [[]])[0] as string[]) || [];
  // Merge update fields
  const merged: string[] = [
    existing[0] || "",
    updates.title ?? existing[1] ?? "",
    updates.summary ?? existing[2] ?? "",
    updates.source ?? existing[3] ?? "",
    updates.url ?? existing[4] ?? "",
    updates.category ?? existing[5] ?? "",
    updates.tag ?? existing[6] ?? "",
    updates.publishedAt ?? existing[7] ?? "",
    updates.fetchedAt ?? existing[8] ?? "",
    updates.status ?? existing[9] ?? "",
  ];
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_NAME}!A${rowIndex}:J${rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [merged] },
  });
}

export async function deleteNewsRow(rowIndex: number): Promise<void> {
  // Soft delete — set status to "deleted"
  await updateNewsRow(rowIndex, { status: "deleted" });
}

export async function testConnection(): Promise<{ ok: boolean; rowCount: number; sheetTitle: string }> {
  const sheets = initSheetsClient();
  const res = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID });
  const sheet = res.data.sheets?.find((s) => s.properties?.title === SHEET_NAME);
  const rowCount = sheet?.properties?.gridProperties?.rowCount ?? 0;
  return {
    ok: true,
    rowCount,
    sheetTitle: res.data.properties?.title ?? "Untitled",
  };
}
