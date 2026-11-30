import Link from "next/link";
import { notFound } from "next/navigation";
import { getDeviceBySlug } from "@/lib/queries";
import { formatInr, formatNumber } from "@/lib/format";
import { ScoreBadge, ScoreBar } from "@/components/ScoreBadge";
import {
  ArrowLeft,
  Scale,
  CheckCircle2,
  XCircle,
  FlaskConical,
  ExternalLink,
  Cpu,
  Smartphone,
  Camera,
  BatteryCharging,
  Wifi,
} from "lucide-react";


export default async function DeviceSpecPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const device = await getDeviceBySlug(slug);

  if (!device) {
    notFound();
  }

  const specSections = [
    {
      title: "Performance & Architecture",
      icon: Cpu,
      rows: [
        { label: "Chipset (Canonical)", value: device.soc.name },
        { label: "Fabrication Process", value: `${device.soc.processNm} nm` },
        { label: "CPU Architecture", value: device.soc.cpuArchitecture },
        { label: "GPU", value: device.soc.gpu },
        { label: "AnTuTu Benchmark (v10)", value: formatNumber(device.soc.antutuScore) },
        {
          label: "Geekbench 6 (Single / Multi)",
          value: `${formatNumber(device.soc.geekbenchSingle)} / ${formatNumber(device.soc.geekbenchMulti)}`,
        },
        { label: "RAM & Storage Standard", value: `${device.ramType} + ${device.storageType}` },
        { label: "Expandable Storage", value: device.expandableStorage ? "Yes (microSD)" : "No" },
      ],
    },
    {
      title: "Display",
      icon: Smartphone,
      rows: [
        { label: "Screen Size", value: `${device.displaySizeInches} inches` },
        { label: "Panel Technology", value: device.displayType },
        { label: "Resolution & Density", value: `${device.displayResolution} (${device.displayPpi} PPI)` },
        { label: "Refresh Rate", value: `${device.refreshRateHz} Hz ${device.isLtpo ? "(LTPO Adaptive)" : ""}` },
        { label: "Claimed Peak Brightness", value: `${formatNumber(device.peakBrightnessNits)} nits` },
        { label: "HDR Certification", value: device.hdrSupport },
        { label: "Glass Protection", value: device.screenProtection },
      ],
    },
    {
      title: "Camera System",
      icon: Camera,
      rows: [
        {
          label: "Primary Rear Camera",
          value: `${device.mainCameraMp} MP, ${device.mainCameraAperture}${device.mainCameraOis ? ", OIS" : " (No OIS)"}`,
        },
        {
          label: "Primary Image Sensor",
          value: device.mainSensor
            ? `${device.mainSensor.name} (${device.mainSensor.pixelSizeUm}µm pixels)`
            : "Undisclosed",
        },
        {
          label: "Ultrawide Camera",
          value: device.ultrawideCameraMp > 0 ? `${device.ultrawideCameraMp} MP` : "None",
        },
        {
          label: "Telephoto Zoom Camera",
          value:
            device.telephotoCameraMp > 0
              ? `${device.telephotoCameraMp} MP (${device.telephotoZoomOptical}x Optical Zoom)`
              : "None",
        },
        { label: "Rear Video Recording", value: device.rearVideoMax },
        {
          label: "Front Selfie Camera",
          value: `${device.frontCameraMp} MP ${device.frontCameraAutofocus ? "(Autofocus)" : "(Fixed Focus)"} • ${device.frontVideoMax}`,
        },
      ],
    },
    {
      title: "Battery & Charging",
      icon: BatteryCharging,
      rows: [
        { label: "Battery Capacity", value: `${formatNumber(device.batteryMah)} mAh (${device.batteryChemistry})` },
        { label: "Wired Charging", value: `${device.chargingWatt}W` },
        {
          label: "Wireless / Reverse Charging",
          value:
            device.wirelessChargingWatt > 0
              ? `${device.wirelessChargingWatt}W Wireless / ${device.reverseChargingWatt}W Reverse`
              : "Not Supported",
        },
        { label: "Charger Included in Indian Box", value: device.chargerInBox ? "Yes" : "No (Sold Separately)" },
      ],
    },
    {
      title: "Connectivity, Software & Build",
      icon: Wifi,
      rows: [
        { label: "Operating System", value: device.os },
        {
          label: "Update Promise",
          value: `${device.osUpdateYears} Years OS + ${device.securityUpdateYears} Years Security`,
        },
        { label: "5G / Wi-Fi / Bluetooth", value: `5G • ${device.wifiVersion} • Bluetooth ${device.bluetoothVersion}` },
        {
          label: "NFC / IR Blaster / Stereo Speakers",
          value: `${device.hasNfc ? "NFC Yes" : "No NFC"} • ${device.hasIrBlaster ? "IR Blaster Yes" : "No IR"} • ${device.stereoSpeakers ? "Stereo" : "Mono"}`,
        },
        { label: "Ingress Protection", value: device.ipRating },
        { label: "Dimensions & Weight", value: `${device.thicknessMm} mm thickness • ${device.weightGrams} g` },
        { label: "Build Materials", value: `${device.frameMaterial} frame, ${device.backMaterial} back` },
        { label: "Biometrics", value: device.fingerprintType },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-orange-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Phone Finder
        </Link>
        <Link
          href={`/compare?phones=${device.slug},oneplus-13r`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100"
        >
          <Scale className="h-4 w-4" />
          Compare with other phones
        </Link>
      </div>

      {/* Hero Summary Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-orange-100 px-2 py-0.5 text-xs font-bold uppercase text-orange-700">
                {device.brand}
              </span>
              <span className="text-xs text-slate-500">
                Launched {device.launchDate}
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              {device.name}
            </h1>
            {device.editorialReview && (
              <p className="mt-1 text-sm text-slate-600">
                {device.editorialReview.headline}
              </p>
            )}
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <p className="text-xs font-medium text-slate-500">Lowest Price in India</p>
              <p className="text-3xl font-extrabold text-slate-900">
                {formatInr(device.lowestPriceInr)}
              </p>
            </div>
            <ScoreBadge score={device.scoreOverall} />
          </div>
        </div>

        {/* Proprietary SpecScore Breakdown */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-5">
          <ScoreBar label="Display" score={device.scoreDisplay} />
          <ScoreBar label="Performance" score={device.scorePerformance} />
          <ScoreBar label="Camera" score={device.scoreCamera} />
          <ScoreBar label="Battery" score={device.scoreBattery} />
          <ScoreBar label="Value for Money" score={device.scoreValue} />
        </div>
      </div>

      {/* Indian Store Price Comparison Table */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-extrabold text-slate-900">
          Prices Across Indian Stores (By Variant)
        </h2>
        <div className="mt-4 space-y-4">
          {device.variants.map((variant) => (
            <div
              key={variant.id}
              className="overflow-hidden rounded-xl border border-slate-200"
            >
              <div className="bg-slate-100 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                {variant.skuLabel}
              </div>
              <div className="divide-y divide-slate-100">
                {variant.offers.map((offer) => {
                  const discountPct = Math.round(
                    ((offer.mrpInr - offer.priceInr) / offer.mrpInr) * 100
                  );
                  return (
                    <div
                      key={offer.id}
                      className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{offer.merchantName}</p>
                        {offer.bankOfferText && (
                          <p className="text-xs font-medium text-emerald-700">
                            Offer: {offer.bankOfferText}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-lg font-extrabold text-slate-900">
                            {formatInr(offer.priceInr)}
                          </span>
                          {discountPct > 0 && (
                            <div className="text-xs text-slate-400">
                              <span className="line-through">{formatInr(offer.mrpInr)}</span>{" "}
                              <span className="font-semibold text-emerald-600">
                                ({discountPct}% off)
                              </span>
                            </div>
                          )}
                        </div>
                        <a
                          href="#prices"
                          className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-700"
                        >
                          Go to Store
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lab Benchmarks & Editorial Verdict */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {device.labBenchmark && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-orange-600" />
              <h2 className="text-lg font-extrabold text-slate-900">
                SpecLens Lab Test Results
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Measured Peak Brightness</p>
                <p className="text-lg font-extrabold text-slate-900">
                  {formatNumber(device.labBenchmark.measuredPeakNits)} nits
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">20% → 100% Charge Time</p>
                <p className="text-lg font-extrabold text-slate-900">
                  {device.labBenchmark.chargeTime20To100Min} mins
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">30-Min Gaming Drain</p>
                <p className="text-lg font-extrabold text-slate-900">
                  -{device.labBenchmark.gaming30MinBatteryDrainPct}%
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Max Surface Temp</p>
                <p className="text-lg font-extrabold text-slate-900">
                  {device.labBenchmark.maxThermalCelsius}°C
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              {device.labBenchmark.notes}
            </p>
          </div>
        )}

        {device.editorialReview && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-extrabold text-slate-900">
              Expert Verdict & Trade-Offs
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Strengths
                </p>
                <ul className="space-y-1.5">
                  {device.editorialReview.pros.map((pro, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{pro}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-rose-700">
                  Trade-Offs
                </p>
                <ul className="space-y-1.5">
                  {device.editorialReview.cons.map((con, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-orange-50/70 p-3.5 text-xs font-medium leading-relaxed text-slate-800">
              <span className="font-bold text-orange-800">Bottom Line: </span>
              {device.editorialReview.verdict}
            </div>
          </div>
        )}
      </div>

      {/* Full Categorized Spec Sheet */}
      <div className="mt-6 space-y-5">
        {specSections.map((section) => {
          const Icon = section.icon;
          return (
            <div
              key={section.title}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-6 py-3.5">
                <Icon className="h-4 w-4 text-orange-600" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                  {section.title}
                </h3>
              </div>
              <dl className="divide-y divide-slate-100">
                {section.rows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-3 sm:gap-4"
                  >
                    <dt className="text-xs font-semibold text-slate-500">{row.label}</dt>
                    <dd className="text-sm font-medium text-slate-900 sm:col-span-2">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
    </div>
  );
}
