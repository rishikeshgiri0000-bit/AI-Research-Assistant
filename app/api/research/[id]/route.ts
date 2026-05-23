import { NextRequest, NextResponse } from "next/server";
import { sessions, sources, messages } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = sessions.findById(id);
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    return NextResponse.json({ session, sources: sources.findBySession(id), messages: messages.findBySession(id) });
  } catch(e) { console.error(e); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }
}
