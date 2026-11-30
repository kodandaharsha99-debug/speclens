"use client";

import { useState } from "react";
import { DeviceDTO } from "@/lib/queries";
import { Sparkles, Send, ShieldCheck, Loader2 } from "lucide-react";

const PRESET_QUESTIONS = [
  "Which one is better for 3+ years of battery health and software updates?",
  "Compare camera hardware and portrait zoom—which takes better photos?",
  "Which phone gives better sustained gaming performance per rupee?",
];

export function CompareAdvisor({
  selectedDevices,
}: {
  selectedDevices: DeviceDTO[];
}) {
  const [question, setQuestion] = useState(PRESET_QUESTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<{
    answer: string;
    citations: string[];
    mode: string;
  } | null>(null);

  const askAdvisor = async (qText: string) => {
    if (selectedDevices.length < 2 || !qText.trim()) return;
    setQuestion(qText);
    setLoading(true);
    try {
      const res = await fetch("/api/compare-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slugs: selectedDevices.map((d) => d.slug),
          question: qText,
        }),
      });
      const data = await res.json();
      if (res.ok && data.result) {
        setResponse(data.result);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-5 rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50/90 via-amber-50/60 to-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              AI Trade-Off Advisor (Grounded in Verified Specs)
            </h2>
            <p className="text-xs text-slate-600">
              Ask a real-world buying question—answers cite exact lab & hardware metrics with zero invented specs.
            </p>
          </div>
        </div>
        {response && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            {response.mode === "GEMINI_LIVE_GROUNDED"
              ? "Gemini Live • Grounded"
              : "Grounded Spec Synthesis"}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {PRESET_QUESTIONS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => askAdvisor(preset)}
            className="rounded-full border border-orange-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-orange-400 hover:bg-orange-50 hover:text-orange-900"
          >
            {preset}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          askAdvisor(question);
        }}
        className="mt-3 flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything about these phones (e.g., charging speed, telephoto zoom, value)..."
          className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-orange-500 focus:outline-none sm:text-sm"
        />
        <button
          type="submit"
          disabled={loading || selectedDevices.length < 2}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-700 disabled:opacity-50 sm:text-sm"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5" />
              <span>Analyze Trade-Offs</span>
            </>
          )}
        </button>
      </form>

      {response && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
            {response.answer.replace(/\*\*/g, "")}
          </p>
          {response.citations.length > 0 && (
            <div className="mt-3 border-t border-slate-100 pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Verified Database Citations Used:
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {response.citations.map((c, idx) => (
                  <span
                    key={idx}
                    className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
