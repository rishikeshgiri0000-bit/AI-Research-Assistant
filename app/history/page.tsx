import { sessions } from "@/lib/db";
import { HistoryCard } from "@/components/HistoryCard";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function HistoryPage() {
  const all = sessions.list();
  return (
    <div className="max-w-4xl mx-auto w-full px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-forest-50">Research History</h1>
          <p className="text-forest-400 text-sm mt-1">{all.length} past {all.length === 1 ? "session" : "sessions"}</p>
        </div>
        <Link href="/" className="px-4 py-2 rounded-xl bg-forest-700 hover:bg-forest-600 text-forest-50 text-sm font-medium transition-colors">
          New research
        </Link>
      </div>
      {all.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-forest-400 text-lg mb-3">No research sessions yet.</p>
          <Link href="/" className="text-forest-500 hover:text-forest-400 text-sm underline">Start your first search</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {all.map((s) => <HistoryCard key={s.id} id={s.id} query={s.query} status={s.status} createdAt={s.createdAt} />)}
        </div>
      )}
    </div>
  );
}
