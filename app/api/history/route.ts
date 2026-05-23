import { NextResponse } from "next/server";
import { sessions } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return NextResponse.json(sessions.list()); }
  catch(e) { console.error(e); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }
}
