import { QueryInput } from "@/components/QueryInput";

export default function Home() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-2xl space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-forest-800 border border-forest-700 mb-2">
            <svg className="w-7 h-7 text-forest-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-forest-50 tracking-tight">Research AI</h1>
          <p className="text-forest-400 text-lg">Ask anything. Get structured, cited answers from live sources.</p>
        </div>
        <QueryInput />
        <div className="space-y-2">
          <p className="text-forest-400 text-xs text-center font-medium uppercase tracking-wider">Try asking</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {["What caused the 2008 financial crisis?","How does CRISPR work?","Explain quantum computing","History of the Roman Empire"].map((q) => (
              <span key={q} className="text-xs px-3 py-1.5 rounded-full border border-forest-800 bg-forest-900 text-forest-400">{q}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
