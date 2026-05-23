import Link from "next/link";
const STATUS_CLS: Record<string,string> = {
  complete: "bg-forest-700 text-forest-100", processing: "bg-yellow-900 text-yellow-200",
  pending: "bg-forest-800 text-forest-400", failed: "bg-red-900 text-red-200",
};
function formatCreatedAt(value: string) {
  const iso = value.includes("T") ? value : value.replace(" ", "T") + "Z";
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}
export function HistoryCard({ id, query, status, createdAt }: { id:string; query:string; status:string; createdAt:string }) {
  const dateLabel = formatCreatedAt(createdAt);
  return (
    <Link href={`/research/${id}`} className="block group">
      <div className="rounded-xl border border-forest-800 bg-forest-900 p-4 space-y-2 hover:border-forest-700 hover:bg-forest-800 transition-colors">
        <p className="text-forest-50 text-sm font-medium line-clamp-2">{query}</p>
        <div className="flex items-center justify-between">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_CLS[status] ?? STATUS_CLS.pending}`}>{status}</span>
          <span className="text-forest-400 text-xs">{dateLabel}</span>
        </div>
      </div>
    </Link>
  );
}
