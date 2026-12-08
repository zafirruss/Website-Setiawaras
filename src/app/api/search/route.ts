import { NextResponse } from "next/server";
import { searchContent } from "@/lib/queries";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  const results = await searchContent(q, 8);
  return NextResponse.json({ results });
}
