"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DeviceDTO } from "@/lib/queries";
import { formatInr, formatNumber } from "@/lib/format";
import { ScoreBadge } from "./ScoreBadge";
import {
  SlidersHorizontal,
  Cpu,
  Smartphone,
  Camera,
  BatteryCharging,
  Check,
  Plus,
  ArrowRight,
  X,
  RotateCcw,
} from "lucide-react";

export function PhoneFinderClient({ devices }: { devices: DeviceDTO[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [maxPrice, setMaxPrice] = useState<number>(90000);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [only120Hz, setOnly120Hz] = useState(false);
  const [onlyOis, setOnlyOis] = useState(false);
  const [onlyBigBattery, setOnlyBigBattery] = useState(false);
  const [onlyTelephoto, setOnlyTelephoto] = useState(false);
  const [sortBy, setSortBy] = useState<
    "scoreOverall" | "priceAsc" | "priceDesc" | "scorePerformance" | "scoreCamera"
  >("scoreOverall");
  const [compareSlugs, setCompareSlugs] = useState<string[]>([
    "oneplus-13",
    "iqoo-13",
  ]);

  const allBrands = useMemo(
    () => Array.from(new Set(devices.map((d) => d.brand))).sort(),
    [devices]
  );

  const filteredDevices = useMemo(() => {
    return devices
      .filter((d) => {
        if (
          searchQuery.trim() &&
          !`${d.name} ${d.brand} ${d.soc.name}`
            .toLowerCase()
            .includes(searchQuery.toLowerCase())
        ) {
          return false;
        }
        if (d.lowestPriceInr > maxPrice) return false;
        if (selectedBrands.length > 0 && !selectedBrands.includes(d.brand))
          return false;
        if (only120Hz && d.refreshRateHz < 120) return false;
        if (onlyOis && !d.mainCameraOis) return false;
        if (onlyBigBattery && d.batteryMah < 5500) return false;
        if (onlyTelephoto && d.telephotoCameraMp === 0) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "priceAsc") return a.lowestPriceInr - b.lowestPriceInr;
        if (sortBy === "priceDesc") return b.lowestPriceInr - a.lowestPriceInr;
        if (sortBy === "scorePerformance")
          return b.scorePerformance - a.scorePerformance;
        if (sortBy === "scoreCamera") return b.scoreCamera - a.scoreCamera;
        return b.scoreOverall - a.scoreOverall;
      });
  }, [
    devices,
    searchQuery,
    maxPrice,
    selectedBrands,
    only120Hz,
    onlyOis,
    onlyBigBattery,
    onlyTelephoto,
    sortBy,
  ]);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  };

  const resetFilters = () => {
    setSearchQuery("");
    setMaxPrice(90000);
    setSelectedBrands([]);
    setOnly120Hz(false);
    setOnlyOis(false);
    setOnlyBigBattery(false);
    setOnlyTelephoto(false);
  };

  const comparedDevices = devices.filter((d) => compareSlugs.includes(d.slug));

  return (
    <div className="pb-24">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Mobile Phone Finder & Spec Comparison
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Normalized hardware specs, verified camera sensors, lab benchmarks & live Indian store prices.
              </p>
            </div>
            <div className="w-full md:w-80">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search phone, Snapdragon, Dimensity..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick Budget:
            </span>
            {[
              { label: "Under ₹20,000", val: 20000 },
              { label: "Under ₹30,000", val: 30000 },
              { label: "Under ₹45,000", val: 45000 },
              { label: "Under ₹60,000", val: 60000 },
              { label: "All Phones", val: 90000 },
            ].map((preset) => (
              <button
                key={preset.val}
                onClick={() => setMaxPrice(preset.val)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  maxPrice === preset.val
                    ? "bg-orange-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <aside className="lg:col-span-3">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <SlidersHorizontal className="h-4 w-4 text-orange-600" />
                <span>Filters</span>
              </div>
              <button
                onClick={resetFilters}
                className="flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            <div className="mt-4 border-b border-slate-100 pb-4">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-700">Max Price</span>
                <span className="text-orange-600">{formatInr(maxPrice)}</span>
              </div>
              <input
                type="range"
                min={15000}
                max={90000}
                step={2500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="mt-2 w-full accent-orange-600"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>₹15,000</span>
                <span>₹90,000+</span>
              </div>
            </div>

            <div className="mt-4 border-b border-slate-100 pb-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Brand
              </p>
              <div className="space-y-1.5">
                {allBrands.map((brand) => (
                  <label
                    key={brand}
                    className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 hover:text-slate-900"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brand)}
                      onChange={() => toggleBrand(brand)}
                      className="h-4 w-4 rounded border-slate-300 accent-orange-600"
                    />
                    <span>{brand}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Must-Have Hardware
              </p>
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={only120Hz}
                    onChange={(e) => setOnly120Hz(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-orange-600"
                  />
                  <span>120Hz+ Smooth Display</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={onlyOis}
                    onChange={(e) => setOnlyOis(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-orange-600"
                  />
                  <span>OIS Primary Camera</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={onlyTelephoto}
                    onChange={(e) => setOnlyTelephoto(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-orange-600"
                  />
                  <span>Dedicated Telephoto Zoom</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={onlyBigBattery}
                    onChange={(e) => setOnlyBigBattery(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-orange-600"
                  />
                  <span>5,500mAh+ Battery</span>
                </label>
              </div>
            </div>
          </div>
        </aside>

        <section className="lg:col-span-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-sm font-medium text-slate-700">
              Showing{" "}
              <span className="font-bold text-slate-900">
                {filteredDevices.length}
              </span>{" "}
              smartphones
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="text-xs font-medium text-slate-500">
                Sort by:
              </label>
              <select
                id="sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
              >
                <option value="scoreOverall">SpecScore (High to Low)</option>
                <option value="priceAsc">Price (Low to High)</option>
                <option value="priceDesc">Price (High to Low)</option>
                <option value="scorePerformance">Performance Score</option>
                <option value="scoreCamera">Camera Score</option>
              </select>
            </div>
          </div>

          {filteredDevices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-semibold text-slate-800">
                No phones match your current filter combination.
              </p>
              <button
                onClick={resetFilters}
                className="mt-3 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDevices.map((phone) => {
                const isCompared = compareSlugs.includes(phone.slug);
                const bestOffer = phone.variants[0]?.offers[0];

                return (
                  <div
                    key={phone.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-orange-300 hover:shadow-md"
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                              {phone.brand}
                            </span>
                            <Link
                              href={`/phones/${phone.slug}`}
                              className="block text-xl font-extrabold text-slate-900 hover:text-orange-600"
                            >
                              {phone.name}
                            </Link>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {phone.os} • {phone.osUpdateYears} yrs OS updates • {phone.ipRating}
                            </p>
                          </div>
                          <ScoreBadge score={phone.scoreOverall} />
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
                          <div className="flex items-start gap-2.5">
                            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                            <div>
                              <p className="text-[11px] font-semibold uppercase text-slate-400">
                                Performance
                              </p>
                              <p className="text-xs font-bold text-slate-800">
                                {phone.soc.name.replace("Qualcomm ", "").replace("MediaTek ", "")}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                AnTuTu: {formatNumber(phone.soc.antutuScore)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5">
                            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                            <div>
                              <p className="text-[11px] font-semibold uppercase text-slate-400">
                                Display
                              </p>
                              <p className="text-xs font-bold text-slate-800">
                                {phone.displaySizeInches}&quot; {phone.refreshRateHz}Hz
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {phone.displayType}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5">
                            <Camera className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                            <div>
                              <p className="text-[11px] font-semibold uppercase text-slate-400">
                                Camera
                              </p>
                              <p className="text-xs font-bold text-slate-800">
                                {phone.mainCameraMp}MP {phone.mainCameraOis ? "OIS" : ""}
                                {phone.telephotoCameraMp > 0
                                  ? ` + ${phone.telephotoZoomOptical}x Tele`
                                  : ""}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {phone.mainSensor?.name ?? "Standard Sensor"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5">
                            <BatteryCharging className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                            <div>
                              <p className="text-[11px] font-semibold uppercase text-slate-400">
                                Battery
                              </p>
                              <p className="text-xs font-bold text-slate-800">
                                {phone.batteryMah} mAh
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {phone.chargingWatt}W Wired{" "}
                                {phone.chargerInBox ? "(In Box)" : ""}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between border-t border-slate-100 pt-3 md:w-56 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            Starts at ({phone.variants[0]?.skuLabel.split(" + ")[0]})
                          </p>
                          <p className="text-2xl font-extrabold text-slate-900">
                            {formatInr(phone.lowestPriceInr)}
                          </p>
                          {bestOffer && (
                            <p className="mt-0.5 text-xs font-medium text-emerald-700">
                              Best on {bestOffer.merchantName}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-col gap-2">
                          <Link
                            href={`/phones/${phone.slug}`}
                            className="flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-600"
                          >
                            View Full Specs & Prices
                          </Link>
                          <button
                            onClick={() => toggleCompare(phone.slug)}
                            className={`flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                              isCompared
                                ? "border-orange-600 bg-orange-50 text-orange-700"
                                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {isCompared ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Added to Compare
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                Add to Compare
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {comparedDevices.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Compare ({comparedDevices.length}/3):
              </span>
              {comparedDevices.map((d) => (
                <span
                  key={d.slug}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-800"
                >
                  {d.name}
                  <button
                    onClick={() => toggleCompare(d.slug)}
                    className="text-slate-400 hover:text-red-600"
                    aria-label={`Remove ${d.name}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>

            <Link
              href={`/compare?phones=${comparedDevices.map((d) => d.slug).join(",")}`}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-orange-700"
            >
              <span>Compare Side-by-Side</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
