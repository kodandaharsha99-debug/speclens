"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ScoreBadge } from "./ScoreBadge";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Loader2,
  FileText,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";

export interface DraftDeviceItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  os: string;
  displaySizeInches: number;
  displayType: string;
  refreshRateHz: number;
  socName: string;
  sensorName: string;
  mainCameraMp: number;
  mainCameraOis: boolean;
  telephotoCameraMp: number;
  batteryMah: number;
  chargingWatt: number;
  ipRating: string;
  priceInr: number;
  scoreOverall: number;
  warnings: string[];
  mode: string;
  extracted?: any;
  socId?: string;
  sensorId?: string | null;
}

const SAMPLE_PRESS_RELEASES = [
  {
    label: "1. Realme GT 7 Pro (India vs China Variant Test)",
    text: `Realme GT 7 Pro launched in India at ₹59,999 on Amazon.in with ₹3,000 ICICI instant bank discount.
Powered by the flagship Qualcomm Snapdragon 8 Elite (3nm) with LPDDR5X RAM and UFS 4.0 storage.
Features a 6.78-inch 1.5K 120Hz LTPO Eco2 OLED Plus display with 6500 nits peak brightness and Dolby Vision.
Camera setup includes a 50MP Sony IMX906 primary sensor with OIS, a 50MP Sony LYT-600 3x optical periscope telephoto lens, and an 8MP ultrawide.
Note: While the China variant packs a 6500mAh battery, the Indian retail unit houses a 5800mAh Silicon-Carbon battery with 120W SuperVOOC charger in the box and IP68 / IP69 rating. Runs Android 15 (Realme UI 6.0) with 3 years of OS updates.`,
  },
  {
    label: "2. Redmi Note 14 Pro+ 5G (Mid-Range India Launch)",
    text: `Redmi Note 14 Pro+ 5G debuts in India starting at ₹30,999 (8GB + 256GB) on Flipkart with ₹2,000 HDFC card offer.
Equipped with Qualcomm Snapdragon 7s Gen 3 (4nm), 6.67-inch 1.5K 120Hz curved AMOLED display protected by Corning Gorilla Glass Victus 2 and 3000 nits peak brightness.
Triple rear camera: 50MP Light Fusion 800 primary camera with OIS, 50MP 2.5x telephoto portrait camera, and 8MP ultrawide.
Massive 6200mAh Silicon-Carbon battery with 90W HyperCharge adapter included in the box. IP68 / IP69 water and dust resistance, stereo speakers, and IR blaster.`,
  },
  {
    label: "3. Nothing Phone (3a) (Budget-Mid Stress Test)",
    text: `Nothing Phone (3a) India launch price set at ₹24,999 on Flipkart.
Runs Nothing OS 3.1 based on Android 15 with 3 years of OS updates and 4 years security patches.
Specs: 6.77-inch FHD+ 120Hz Flexible AMOLED (3000 nits), Qualcomm Snapdragon 7s Gen 3, 50MP main camera with OIS, 50MP 2x telephoto camera, 8MP ultrawide, 32MP selfie camera, 5000mAh battery with 50W wired charging (no charger in box), IP64 rating.`,
  },
];

export function IngestStagingClient({
  initialDrafts,
  hasGeminiKey,
}: {
  initialDrafts: DraftDeviceItem[];
  hasGeminiKey: boolean;
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<DraftDeviceItem[]>(initialDrafts);
  const [rawText, setRawText] = useState(SAMPLE_PRESS_RELEASES[0].text);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<any>(null);
  const [publishedMessage, setPublishedMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [edits, setEdits] = useState<
    Record<
      string,
      { name: string; priceInr: number; batteryMah: number; chargingWatt: number }
    >
  >(() =>
    Object.fromEntries(
      initialDrafts.map((d) => [
        d.id,
        {
          name: d.name,
          priceInr: d.priceInr,
          batteryMah: d.batteryMah,
          chargingWatt: d.chargingWatt,
        },
      ])
    )
  );

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsExtracting(true);
    setExtractError(null);
    setLastResult(null);
    setPublishedMessage(null);

    try {
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Extraction failed");
      }
      setLastResult(data.result);
      if (data.result?.draftItem) {
        const item: DraftDeviceItem = data.result.draftItem;
        setDrafts((prev) => [item, ...prev.filter((p) => p.id !== item.id)]);
        setEdits((prev) => ({
          ...prev,
          [item.id]: {
            name: item.name,
            priceInr: item.priceInr,
            batteryMah: item.batteryMah,
            chargingWatt: item.chargingWatt,
          },
        }));
      }
    } catch (err: any) {
      setExtractError(err.message);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDecision = async (id: string, action: "APPROVE" | "REJECT") => {
    setBusyId(id);
    setPublishedMessage(null);
    try {
      const targetDraft = drafts.find((d) => d.id === id);
      const payload =
        action === "APPROVE"
          ? { action: "APPROVE", ...(edits[id] || {}), draftFallback: targetDraft }
          : { action: "REJECT" };

      const res = await fetch(`/api/devices/${id}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setDrafts((prev) => prev.filter((d) => d.id !== id));
        if (action === "APPROVE") {
          setPublishedMessage(
            `Published "${data.device?.name || targetDraft?.name}" to the live catalog.`
          );
        }
        router.refresh();
      } else {
        setExtractError(data.error || "Failed to update draft");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-orange-100 px-2 py-0.5 text-xs font-bold uppercase text-orange-700">
              Data Pipeline
            </span>
            <span
              className={`rounded px-2 py-0.5 text-xs font-semibold ${
                hasGeminiKey
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {hasGeminiKey
                ? "Gemini 2.5 Flash Active"
                : "Fallback Parser Active (Add GEMINI_API_KEY for live LLM)"}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            AI Spec Ingestion & Human-Approval Staging Queue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Paste raw OEM launch announcements. Entities are normalized against canonical SoC/sensor tables and held in DRAFT until human sign-off.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <FileText className="h-4 w-4 text-orange-600" />
              <span>1. Paste Raw Launch Spec Sheet</span>
            </div>

            <div className="mt-3">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Load Test Press Release:
              </p>
              <div className="flex flex-col gap-1.5">
                {SAMPLE_PRESS_RELEASES.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => setRawText(sample.text)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleExtract} className="mt-4">
              <textarea
                rows={9}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste smartphone launch press release, Amazon/Flipkart product description, or spec sheet..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs leading-relaxed text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
              />

              {extractError && (
                <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {extractError}
                </div>
              )}

              <button
                type="submit"
                disabled={isExtracting}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-orange-700 disabled:opacity-60"
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Extracting & Normalizing Specs...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Extract to Staging Queue (DRAFT)</span>
                  </>
                )}
              </button>
            </form>

            {lastResult && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
                <p className="font-bold text-emerald-900">
                  Extracted &quot;{lastResult.name}&quot; to Staging Queue
                </p>
                <p className="mt-1 text-emerald-800">
                  • Engine: <span className="font-semibold">{lastResult.mode}</span>
                </p>
                {lastResult.fallbackReason && (
                  <p className="mt-1 break-words text-amber-900">
                    • Fallback Reason: <span className="font-semibold">{lastResult.fallbackReason}</span>
                  </p>
                )}
                <p className="mt-1 text-emerald-800">
                  • Canonical SoC: <span className="font-semibold">{lastResult.matchedSoc}</span>
                </p>
                <p className="text-emerald-800">
                  • Canonical Sensor: <span className="font-semibold">{lastResult.matchedSensor}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-orange-600" />
                <span>2. Staging Review Queue ({drafts.length} Pending)</span>
              </div>
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
              >
                <span>View Live Catalog</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {publishedMessage && (
              <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                {publishedMessage}
              </div>
            )}

            {drafts.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  No unreviewed DRAFT devices in the staging queue.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Run the AI Spec Extractor on the left to stage a new smartphone for review.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                {drafts.map((draft) => {
                  const currentEdit = edits[draft.id] || {
                    name: draft.name,
                    priceInr: draft.priceInr,
                    batteryMah: draft.batteryMah,
                    chargingWatt: draft.chargingWatt,
                  };

                  return (
                    <div
                      key={draft.id}
                      className="rounded-xl border border-amber-300 bg-amber-50/30 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-amber-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
                              DRAFT • NEEDS APPROVAL
                            </span>
                            <span className="text-xs text-slate-500">{draft.brand}</span>
                          </div>
                          <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                            {draft.name}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {draft.socName} • {draft.displaySizeInches}&quot; {draft.displayType} ({draft.refreshRateHz}Hz) • {draft.mainCameraMp}MP {draft.mainCameraOis ? "OIS" : ""} ({draft.sensorName})
                          </p>
                        </div>
                        <ScoreBadge score={draft.scoreOverall} size="sm" />
                      </div>

                      {draft.warnings.length > 0 && (
                        <div className="mt-3 space-y-1.5 rounded-lg border border-amber-300 bg-amber-100/70 p-3">
                          {draft.warnings.map((w, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2 text-xs font-medium text-amber-950"
                            >
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                              <span>{w}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-4">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-400">
                            Model Name
                          </label>
                          <input
                            type="text"
                            value={currentEdit.name}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [draft.id]: { ...currentEdit, name: e.target.value },
                              }))
                            }
                            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-400">
                            India Price (₹)
                          </label>
                          <input
                            type="number"
                            value={currentEdit.priceInr}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [draft.id]: {
                                  ...currentEdit,
                                  priceInr: Number(e.target.value),
                                },
                              }))
                            }
                            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-400">
                            Battery (mAh)
                          </label>
                          <input
                            type="number"
                            value={currentEdit.batteryMah}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [draft.id]: {
                                  ...currentEdit,
                                  batteryMah: Number(e.target.value),
                                },
                              }))
                            }
                            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-400">
                            Charging (W)
                          </label>
                          <input
                            type="number"
                            value={currentEdit.chargingWatt}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [draft.id]: {
                                  ...currentEdit,
                                  chargingWatt: Number(e.target.value),
                                },
                              }))
                            }
                            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyId === draft.id}
                          onClick={() => handleDecision(draft.id, "REJECT")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Discard Draft
                        </button>
                        <button
                          type="button"
                          disabled={busyId === draft.id}
                          onClick={() => handleDecision(draft.id, "APPROVE")}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve & Publish Live
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
