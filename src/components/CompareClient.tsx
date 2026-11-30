"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DeviceDTO } from "@/lib/queries";
import { formatInr, formatNumber } from "@/lib/format";
import { ScoreBadge } from "./ScoreBadge";
import { CompareAdvisor } from "./CompareAdvisor";
import { Trophy } from "lucide-react";

interface SpecRowConfig {
  category: string;
  label: string;
  getValue: (d: DeviceDTO) => string;
  getNumeric?: (d: DeviceDTO) => number;
  higherIsBetter?: boolean;
}

const COMPARE_ROWS: SpecRowConfig[] = [
  {
    category: "Pricing & Value",
    label: "Lowest Indian Store Price",
    getValue: (d) => formatInr(d.lowestPriceInr),
    getNumeric: (d) => d.lowestPriceInr,
    higherIsBetter: false,
  },
  {
    category: "Pricing & Value",
    label: "Overall SpecScore",
    getValue: (d) => `${d.scoreOverall}%`,
    getNumeric: (d) => d.scoreOverall,
    higherIsBetter: true,
  },
  {
    category: "Pricing & Value",
    label: "Value-for-Money Score",
    getValue: (d) => `${d.scoreValue} / 100`,
    getNumeric: (d) => d.scoreValue,
    higherIsBetter: true,
  },
  {
    category: "Performance",
    label: "Processor (Canonical SoC)",
    getValue: (d) => d.soc.name,
  },
  {
    category: "Performance",
    label: "Fabrication Node",
    getValue: (d) => `${d.soc.processNm} nm`,
    getNumeric: (d) => d.soc.processNm,
    higherIsBetter: false,
  },
  {
    category: "Performance",
    label: "AnTuTu v10 Score",
    getValue: (d) => formatNumber(d.soc.antutuScore),
    getNumeric: (d) => d.soc.antutuScore,
    higherIsBetter: true,
  },
  {
    category: "Performance",
    label: "Geekbench 6 Multi-Core",
    getValue: (d) => formatNumber(d.soc.geekbenchMulti),
    getNumeric: (d) => d.soc.geekbenchMulti,
    higherIsBetter: true,
  },
  {
    category: "Performance",
    label: "RAM & Storage Type",
    getValue: (d) => `${d.ramType} + ${d.storageType}`,
  },
  {
    category: "Display",
    label: "Screen Size & Panel",
    getValue: (d) => `${d.displaySizeInches}" ${d.displayType}`,
  },
  {
    category: "Display",
    label: "Resolution & Sharpness",
    getValue: (d) => `${d.displayResolution} (${d.displayPpi} PPI)`,
    getNumeric: (d) => d.displayPpi,
    higherIsBetter: true,
  },
  {
    category: "Display",
    label: "Refresh Rate",
    getValue: (d) => `${d.refreshRateHz} Hz ${d.isLtpo ? "(LTPO)" : ""}`,
    getNumeric: (d) => d.refreshRateHz,
    higherIsBetter: true,
  },
  {
    category: "Display",
    label: "Lab Measured Peak Brightness",
    getValue: (d) =>
      d.labBenchmark
        ? `${formatNumber(d.labBenchmark.measuredPeakNits)} nits`
        : `${formatNumber(d.peakBrightnessNits)} nits (claimed)`,
    getNumeric: (d) =>
      d.labBenchmark ? d.labBenchmark.measuredPeakNits : d.peakBrightnessNits,
    higherIsBetter: true,
  },
  {
    category: "Camera",
    label: "Primary Camera & Sensor",
    getValue: (d) =>
      `${d.mainCameraMp}MP ${d.mainCameraOis ? "OIS" : "No OIS"} (${d.mainSensor?.name ?? "Standard"})`,
  },
  {
    category: "Camera",
    label: "Ultrawide Camera",
    getValue: (d) => (d.ultrawideCameraMp > 0 ? `${d.ultrawideCameraMp} MP` : "None"),
    getNumeric: (d) => d.ultrawideCameraMp,
    higherIsBetter: true,
  },
  {
    category: "Camera",
    label: "Optical Telephoto Zoom",
    getValue: (d) =>
      d.telephotoCameraMp > 0
        ? `${d.telephotoCameraMp} MP (${d.telephotoZoomOptical}x Optical)`
        : "None",
    getNumeric: (d) => d.telephotoZoomOptical,
    higherIsBetter: true,
  },
  {
    category: "Camera",
    label: "Max Rear Video",
    getValue: (d) => d.rearVideoMax,
  },
  {
    category: "Battery & Charging",
    label: "Battery Capacity",
    getValue: (d) => `${formatNumber(d.batteryMah)} mAh (${d.batteryChemistry})`,
    getNumeric: (d) => d.batteryMah,
    higherIsBetter: true,
  },
  {
    category: "Battery & Charging",
    label: "Wired Charging Speed",
    getValue: (d) => `${d.chargingWatt}W ${d.chargerInBox ? "(In Box)" : "(No Charger)"}`,
    getNumeric: (d) => d.chargingWatt,
    higherIsBetter: true,
  },
  {
    category: "Battery & Charging",
    label: "Lab 20–100% Charge Time",
    getValue: (d) =>
      d.labBenchmark ? `${d.labBenchmark.chargeTime20To100Min} mins` : "N/A",
    getNumeric: (d) => d.labBenchmark?.chargeTime20To100Min ?? 999,
    higherIsBetter: false,
  },
  {
    category: "Battery & Charging",
    label: "Wireless Charging",
    getValue: (d) =>
      d.wirelessChargingWatt > 0 ? `${d.wirelessChargingWatt}W` : "None",
    getNumeric: (d) => d.wirelessChargingWatt,
    higherIsBetter: true,
  },
  {
    category: "Software & Build",
    label: "OS & Update Promise",
    getValue: (d) => `${d.os} (${d.osUpdateYears} yrs OS)`,
    getNumeric: (d) => d.osUpdateYears,
    higherIsBetter: true,
  },
  {
    category: "Software & Build",
    label: "Water & Dust Rating",
    getValue: (d) => d.ipRating,
  },
  {
    category: "Software & Build",
    label: "Weight",
    getValue: (d) => `${d.weightGrams} g`,
    getNumeric: (d) => d.weightGrams,
    higherIsBetter: false,
  },
];

export function CompareClient({
  allDevices,
  selectedDevices,
}: {
  allDevices: DeviceDTO[];
  selectedDevices: DeviceDTO[];
}) {
  const router = useRouter();
  const [diffOnly, setDiffOnly] = useState(false);

  const handleSelectChange = (index: number, newSlug: string) => {
    const slugs = selectedDevices.map((d) => d.slug);
    if (newSlug === "") {
      slugs.splice(index, 1);
    } else {
      slugs[index] = newSlug;
    }
    const unique = Array.from(new Set(slugs.filter(Boolean)));
    router.push(`/compare?phones=${unique.join(",")}`);
  };

  const slots = [
    selectedDevices[0]?.slug ?? "",
    selectedDevices[1]?.slug ?? "",
    selectedDevices[2]?.slug ?? "",
  ];

  const categories = Array.from(new Set(COMPARE_ROWS.map((r) => r.category)));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Side-by-Side Smartphone Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Objective hardware differences, lab-measured numbers, and category winners.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-xs">
          <input
            type="checkbox"
            checked={diffOnly}
            onChange={(e) => setDiffOnly(e.target.checked)}
            className="h-4 w-4 rounded accent-orange-600"
          />
          <span>Highlight Differences Only</span>
        </label>
      </div>

      <CompareAdvisor selectedDevices={selectedDevices} />

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80">
              <th className="w-1/4 p-4 align-top">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Select up to 3 phones
                </p>
              </th>
              {[0, 1, 2].map((idx) => {
                const phone = selectedDevices[idx];
                return (
                  <th key={idx} className="w-1/4 border-l border-slate-200 p-4 align-top">
                    <select
                      value={slots[idx]}
                      onChange={(e) => handleSelectChange(idx, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-orange-500 focus:outline-none"
                    >
                      <option value="">
                        {idx === 2 ? "+ Add 3rd phone (optional)" : "Choose a phone..."}
                      </option>
                      {allDevices.map((d) => (
                        <option key={d.slug} value={d.slug}>
                          {d.name} ({formatInr(d.lowestPriceInr)})
                        </option>
                      ))}
                    </select>

                    {phone && (
                      <div className="mt-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-bold uppercase text-orange-600">
                              {phone.brand}
                            </span>
                            <Link
                              href={`/phones/${phone.slug}`}
                              className="block text-base font-extrabold text-slate-900 hover:text-orange-600"
                            >
                              {phone.name}
                            </Link>
                          </div>
                          <ScoreBadge score={phone.scoreOverall} size="sm" />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-slate-900">
                          {formatInr(phone.lowestPriceInr)}
                        </p>
                      </div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {categories.map((category) => {
              const rowsInCategory = COMPARE_ROWS.filter((r) => {
                if (r.category !== category) return false;
                if (!diffOnly || selectedDevices.length < 2) return true;
                const values = new Set(selectedDevices.map((d) => r.getValue(d)));
                return values.size > 1;
              });

              if (rowsInCategory.length === 0) return null;

              return (
                <Fragment key={category}>
                  <tr className="bg-slate-100/90">
                    <td
                      colSpan={4}
                      className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-slate-700"
                    >
                      {category}
                    </td>
                  </tr>
                  {rowsInCategory.map((row) => {
                    let bestVal: number | null = null;
                    if (row.getNumeric && selectedDevices.length >= 2) {
                      const nums = selectedDevices.map((d) => row.getNumeric!(d));
                      const uniqueNums = new Set(nums);
                      if (uniqueNums.size > 1) {
                        bestVal = row.higherIsBetter
                          ? Math.max(...nums)
                          : Math.min(...nums);
                      }
                    }

                    return (
                      <tr
                        key={row.label}
                        className="border-t border-slate-100 hover:bg-slate-50/60"
                      >
                        <td className="px-4 py-3 text-xs font-semibold text-slate-600">
                          {row.label}
                        </td>
                        {[0, 1, 2].map((idx) => {
                          const phone = selectedDevices[idx];
                          if (!phone) {
                            return (
                              <td
                                key={idx}
                                className="border-l border-slate-100 px-4 py-3 text-xs text-slate-300"
                              >
                                —
                              </td>
                            );
                          }

                          const isWinner =
                            bestVal !== null &&
                            row.getNumeric &&
                            row.getNumeric(phone) === bestVal;

                          return (
                            <td
                              key={idx}
                              className={`border-l border-slate-100 px-4 py-3 text-sm ${
                                isWinner
                                  ? "bg-emerald-50/60 font-bold text-emerald-900"
                                  : "font-medium text-slate-800"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span>{row.getValue(phone)}</span>
                                {isWinner && (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                    <Trophy className="h-2.5 w-2.5" />
                                    Best
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
