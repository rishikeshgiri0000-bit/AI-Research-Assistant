"use client";
interface CitationBadgeProps { number: number; url: string; title?: string; }
export function CitationBadge({ number, url, title }: CitationBadgeProps) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" title={title || url}
       className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold bg-forest-700 text-forest-50 hover:bg-forest-500 transition-colors mx-0.5 align-super leading-none">
      {number}
    </a>
  );
}
