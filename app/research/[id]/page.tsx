import { notFound } from "next/navigation";
import { sessions, sources, messages } from "@/lib/db";
import { StreamingReport } from "@/components/StreamingReport";
import { SourcePanel } from "@/components/SourcePanel";
import { FollowupChat } from "@/components/FollowupChat";

interface Props { params: Promise<{ id: string }> }

export default async function ResearchPage({ params }: Props) {
  const { id } = await params;
  const session = sessions.findById(id);
  if (!session) notFound();

  const srcs = sources.findBySession(id).map((s) => ({
    id: s.id, url: s.url, title: s.title, snippet: s.snippet, relevance: s.relevance,
  }));
  const msgs = messages.findBySession(id).map((m) => ({
    role: m.role as "user" | "assistant", content: m.content,
  }));

  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-forest-50 leading-tight">{session.query}</h1>
        <p className="text-forest-400 text-sm mt-1">
          {new Date(session.createdAt).toLocaleString()} · {srcs.length} sources
        </p>
      </div>
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 lg:max-w-[65%] space-y-6 min-w-0">
          <div className="rounded-xl border border-forest-800 bg-forest-900 p-6">
            <StreamingReport sessionId={id} initialReport={session.report} sources={srcs} />
          </div>
          {srcs.length > 0 && <FollowupChat sessionId={id} initialMessages={msgs} />}
        </div>
        <div className="lg:w-[35%] flex-shrink-0">
          <SourcePanel sources={srcs} />
        </div>
      </div>
    </div>
  );
}
