export function ScoreBadge({
  score,
  size = "md",
}: {
  score: number;
  size?: "sm" | "md" | "lg";
}) {
  const colorClass =
    score >= 88
      ? "bg-emerald-600 text-white border-emerald-700"
      : score >= 80
      ? "bg-green-600 text-white border-green-700"
      : "bg-amber-500 text-white border-amber-600";

  if (size === "sm") {
    return (
      <div
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold shadow-xs ${colorClass}`}
      >
        <span>{score}%</span>
        <span className="text-[10px] font-normal opacity-90">SpecScore</span>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2 text-center shadow-sm ${colorClass}`}
    >
      <span className="text-2xl font-extrabold leading-none">{score}%</span>
      <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider opacity-95">
        SpecScore
      </span>
    </div>
  );
}

export function ScoreBar({ label, score }: { label: string; score: number }) {
  const barColor =
    score >= 88
      ? "bg-emerald-600"
      : score >= 80
      ? "bg-green-600"
      : "bg-amber-500";

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
        <span>{label}</span>
        <span className="text-slate-900">{score} / 100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
