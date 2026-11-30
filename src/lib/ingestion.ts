import { GoogleGenAI } from "@google/genai";
import { prisma } from "./prisma";
import { calculateSpecScores } from "./scoring";

export interface ExtractedPhonePayload {
  name: string;
  brand: string;
  launchDate: string;
  os: string;
  osUpdateYears: number;
  securityUpdateYears: number;
  displaySizeInches: number;
  displayResolution: string;
  displayPpi: number;
  displayType: string;
  refreshRateHz: number;
  isLtpo: boolean;
  peakBrightnessNits: number;
  hdrSupport: string;
  screenProtection: string;
  socRawName: string;
  ramType: string;
  storageType: string;
  expandableStorage: boolean;
  mainCameraMp: number;
  mainCameraAperture: string;
  mainCameraOis: boolean;
  mainSensorRawName: string | null;
  ultrawideCameraMp: number;
  telephotoCameraMp: number;
  telephotoZoomOptical: number;
  rearVideoMax: string;
  frontCameraMp: number;
  frontCameraAutofocus: boolean;
  frontVideoMax: string;
  batteryMah: number;
  batteryChemistry: string;
  chargingWatt: number;
  wirelessChargingWatt: number;
  chargerInBox: boolean;
  wifiVersion: string;
  bluetoothVersion: string;
  hasNfc: boolean;
  hasIrBlaster: boolean;
  ipRating: string;
  weightGrams: number;
  thicknessMm: number;
  frameMaterial: string;
  backMaterial: string;
  fingerprintType: string;
  baseRamGb: number;
  baseStorageGb: number;
  basePriceInr: number;
  mrpInr: number;
  merchantName: string;
  bankOfferText: string | null;
  headline: string;
  pros: string[];
  cons: string[];
  verdict: string;
}

export interface IngestionResult {
  deviceId: string;
  slug: string;
  name: string;
  mode: string;
  fallbackReason?: string;
  matchedSoc: string;
  matchedSensor: string;
  warnings: string[];
  scores: ReturnType<typeof calculateSpecScores>;
  draftItem: {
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
    extracted: ExtractedPhonePayload;
    socId: string;
    sensorId: string | null;
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function detectGuardrailWarnings(
  rawText: string,
  extracted: ExtractedPhonePayload,
  socMatchedCanonical: boolean,
  sensorMatchedCanonical: boolean
): string[] {
  const warnings: string[] = [];

  const mahMatches = Array.from(rawText.matchAll(/(\d{4})\s*mAh/gi)).map((m) =>
    Number(m[1])
  );
  const uniqueMah = Array.from(new Set(mahMatches));
  if (uniqueMah.length > 1) {
    warnings.push(
      `Regional Variant Risk: Multiple battery capacities found in text (${uniqueMah.join(
        "mAh, "
      )}mAh). Verify Indian retail SKU (${extracted.batteryMah}mAh selected).`
    );
  }
  if (/china|chinese variant|global variant/i.test(rawText)) {
    warnings.push(
      "Regional SKU Notice: Source mentions China/Global variants—confirm Indian box charger and band specs before publishing."
    );
  }

  if (!socMatchedCanonical) {
    warnings.push(
      `New SoC Created: "${extracted.socRawName}" was not in SocMaster and was auto-registered. Verify AnTuTu/Geekbench estimates.`
    );
  }
  if (extracted.mainSensorRawName && !sensorMatchedCanonical) {
    warnings.push(
      `New Camera Sensor: "${extracted.mainSensorRawName}" was auto-added to CameraSensorMaster. Verify physical sensor size.`
    );
  }

  if (extracted.batteryMah < 3000 || extracted.batteryMah > 7500) {
    warnings.push(
      `Outlier Battery Value: ${extracted.batteryMah}mAh is outside normal smartphone bounds (3000–7500mAh).`
    );
  }
  if (extracted.basePriceInr < 7000 || extracted.basePriceInr > 200000) {
    warnings.push(
      `Price Verification Needed: ₹${extracted.basePriceInr} looks unusual for Indian retail pricing.`
    );
  }

  return warnings;
}

function fallbackDeterministicParse(rawText: string): ExtractedPhonePayload {
  const lines = rawText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const firstLine = lines[0] || "New Smartphone Pro";
  const nameMatch = firstLine.match(
    /^([A-Za-z0-9\s\(\)\+\-]+?)(?:\s+launched|\s+india|\s+specs|\s*:|\s*-|$)/i
  );
  const name = (nameMatch?.[1] || firstLine).slice(0, 45).trim();
  const brand = name.split(" ")[0] || "Unknown";

  const priceMatch = rawText.match(/(?:₹|Rs\.?|INR)\s*([\d,]{4,7})/i);
  const basePriceInr = priceMatch
    ? Number(priceMatch[1].replace(/,/g, ""))
    : 34999;

  const mahMatch = rawText.match(/(\d{4})\s*mAh/i);
  const batteryMah = mahMatch ? Number(mahMatch[1]) : 5500;

  const wattMatch = rawText.match(/(\d{2,3})\s*W\b/i);
  const chargingWatt = wattMatch ? Number(wattMatch[1]) : 80;

  const sizeMatch = rawText.match(/(\d\.\d{1,2})\s*(?:-|\s)?inch/i);
  const displaySizeInches = sizeMatch ? Number(sizeMatch[1]) : 6.74;

  const hzMatch = rawText.match(/(\d{2,3})\s*Hz/i);
  const refreshRateHz = hzMatch ? Number(hzMatch[1]) : 120;

  const socMatch = rawText.match(
    /(Snapdragon\s+[A-Za-z0-9\s\+]+|Dimensity\s+[A-Za-z0-9\s\+]+|Exynos\s+\d+[a-z]*|Apple\s+A\d+(?:\s+Pro)?)/i
  );
  const socRawName = socMatch ? socMatch[1].trim() : "Snapdragon 8 Gen 3";

  const sensorMatch = rawText.match(
    /(Sony\s+(?:LYT|IMX)[-\s]?\d+[A-Za-z]?|Samsung\s+(?:ISOCELL\s+)?[A-Z0-9]+|Light Fusion\s+\d+)/i
  );

  const hasTelephoto = /telephoto|periscope/i.test(rawText);
  const zoomMatch = rawText.match(/(\d(?:\.\d)?)\s*x\s*(?:optical|periscope|telephoto)/i);

  return {
    name,
    brand,
    launchDate: "2025-02-15",
    os: /iOS/i.test(rawText) ? "iOS 18" : "Android 15",
    osUpdateYears: 3,
    securityUpdateYears: 4,
    displaySizeInches,
    displayResolution: /2K|1440/i.test(rawText)
      ? "1440 x 3168 (2K)"
      : "1264 x 2780 (1.5K)",
    displayPpi: /2K|1440/i.test(rawText) ? 510 : 450,
    displayType: /LTPO/i.test(rawText) ? "LTPO AMOLED" : "AMOLED",
    refreshRateHz,
    isLtpo: /LTPO/i.test(rawText),
    peakBrightnessNits: 3000,
    hdrSupport: "HDR10+, Dolby Vision",
    screenProtection: "Corning Gorilla Glass Victus 2",
    socRawName,
    ramType: "LPDDR5X",
    storageType: /UFS\s*4\.0/i.test(rawText) ? "UFS 4.0" : "UFS 3.1",
    expandableStorage: false,
    mainCameraMp: 50,
    mainCameraAperture: "f/1.8",
    mainCameraOis: /OIS/i.test(rawText),
    mainSensorRawName: sensorMatch ? sensorMatch[1].trim() : null,
    ultrawideCameraMp: /50MP\s*ultrawide/i.test(rawText) ? 50 : 8,
    telephotoCameraMp: hasTelephoto ? 50 : 0,
    telephotoZoomOptical: hasTelephoto ? Number(zoomMatch?.[1] || 3.0) : 0,
    rearVideoMax: "4K @ 60fps",
    frontCameraMp: 32,
    frontCameraAutofocus: false,
    frontVideoMax: "4K @ 30fps",
    batteryMah,
    batteryChemistry: /silicon[-\s]?carbon/i.test(rawText)
      ? "Silicon-Carbon"
      : "Li-Po",
    chargingWatt,
    wirelessChargingWatt: /wireless/i.test(rawText) ? 50 : 0,
    chargerInBox: !/no charger|charger not included/i.test(rawText),
    wifiVersion: /Wi-Fi 7/i.test(rawText) ? "Wi-Fi 7" : "Wi-Fi 6E",
    bluetoothVersion: "5.4",
    hasNfc: true,
    hasIrBlaster: /IR blaster/i.test(rawText),
    ipRating: /IP69/i.test(rawText)
      ? "IP68 / IP69"
      : /IP68/i.test(rawText)
      ? "IP68"
      : "IP65",
    weightGrams: 205,
    thicknessMm: 8.2,
    frameMaterial: "Aluminum",
    backMaterial: "Glass",
    fingerprintType: /ultrasonic/i.test(rawText)
      ? "Ultrasonic"
      : "In-display Optical",
    baseRamGb: 8,
    baseStorageGb: 256,
    basePriceInr,
    mrpInr: basePriceInr + 4000,
    merchantName: /Amazon/i.test(rawText) ? "Amazon.in" : "Flipkart",
    bankOfferText: "₹3,000 instant bank card discount",
    headline: `${name} with ${socRawName} and ${batteryMah}mAh battery`,
    pros: [
      `${socRawName} processor with ${chargingWatt}W fast charging`,
      `${batteryMah}mAh battery capacity`,
    ],
    cons: ["Extracted via fallback parser — verify full secondary camera specs"],
    verdict: `Pending editorial review for ${name} at ₹${basePriceInr.toLocaleString("en-IN")}.`,
  };
}

async function extractWithGemini(
  rawText: string
): Promise<{ payload: ExtractedPhonePayload; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error("NO_API_KEY");
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `You are a hardware specification extraction engine for an Indian smartphone comparison platform (like 91mobiles).
Extract structured smartphone specifications from the raw press release or spec sheet below.
IMPORTANT RULES:
- Prefer INDIAN retail variant specs and Indian Rupee (INR) prices if multiple regions are mentioned.
- Normalize boolean fields strictly (true/false).
- If a secondary spec is unmentioned, provide a realistic conservative default based on the phone's tier.
- Return ONLY valid JSON matching this exact schema:
{
  "name": string,
  "brand": string,
  "launchDate": "YYYY-MM-DD",
  "os": string,
  "osUpdateYears": number,
  "securityUpdateYears": number,
  "displaySizeInches": number,
  "displayResolution": string,
  "displayPpi": number,
  "displayType": string,
  "refreshRateHz": number,
  "isLtpo": boolean,
  "peakBrightnessNits": number,
  "hdrSupport": string,
  "screenProtection": string,
  "socRawName": string,
  "ramType": string,
  "storageType": string,
  "expandableStorage": boolean,
  "mainCameraMp": number,
  "mainCameraAperture": string,
  "mainCameraOis": boolean,
  "mainSensorRawName": string | null,
  "ultrawideCameraMp": number,
  "telephotoCameraMp": number,
  "telephotoZoomOptical": number,
  "rearVideoMax": string,
  "frontCameraMp": number,
  "frontCameraAutofocus": boolean,
  "frontVideoMax": string,
  "batteryMah": number,
  "batteryChemistry": "Silicon-Carbon" | "Li-Po",
  "chargingWatt": number,
  "wirelessChargingWatt": number,
  "chargerInBox": boolean,
  "wifiVersion": string,
  "bluetoothVersion": string,
  "hasNfc": boolean,
  "hasIrBlaster": boolean,
  "ipRating": string,
  "weightGrams": number,
  "thicknessMm": number,
  "frameMaterial": string,
  "backMaterial": string,
  "fingerprintType": string,
  "baseRamGb": number,
  "baseStorageGb": number,
  "basePriceInr": number,
  "mrpInr": number,
  "merchantName": string,
  "bankOfferText": string | null,
  "headline": string,
  "pros": string[],
  "cons": string[],
  "verdict": string
}

RAW INPUT TEXT:
${rawText}`;

  const candidateModels = [
    process.env.GEMINI_MODEL?.trim(),
    "gemini-2.5-flash",
    "gemini-2.0-flash",
  ].filter((m): m is string => Boolean(m));

  let lastErr: any = null;
  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const text = response.text?.trim();
      if (!text) throw new Error(`Empty response from ${model}`);
      const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "");
      return {
        payload: JSON.parse(cleaned) as ExtractedPhonePayload,
        modelUsed: model.toUpperCase().replace(/[^A-Z0-9]+/g, "_"),
      };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error("Gemini extraction failed");
}

export async function ingestRawDeviceSpec(
  rawText: string
): Promise<IngestionResult> {
  let extracted: ExtractedPhonePayload;
  let mode = "GEMINI_2_5_FLASH";
  let fallbackReason: string | undefined;

  try {
    const res = await extractWithGemini(rawText);
    extracted = res.payload;
    mode = res.modelUsed;
  } catch (err: any) {
    extracted = fallbackDeterministicParse(rawText);
    mode = "DETERMINISTIC_FALLBACK";
    fallbackReason = err?.message || "Gemini request failed";
  }

  const allSocs = await prisma.socMaster.findMany();
  const normalizedSocQuery = extracted.socRawName.toLowerCase();
  let matchedSoc = allSocs.find(
    (s) =>
      s.name.toLowerCase().includes(normalizedSocQuery) ||
      normalizedSocQuery.includes(
        s.name.toLowerCase().replace(/qualcomm |mediatek |samsung |apple /i, "")
      )
  );

  let socMatchedCanonical = true;
  if (!matchedSoc) {
    socMatchedCanonical = false;
    const socSlug = slugify(extracted.socRawName) || `soc-${Date.now()}`;
    matchedSoc = await prisma.socMaster.upsert({
      where: { slug: socSlug },
      update: {},
      create: {
        slug: socSlug,
        name: extracted.socRawName,
        brand: extracted.socRawName.split(" ")[0] || "Qualcomm",
        processNm: 4,
        cpuArchitecture: "Octa-core",
        gpu: "Integrated GPU",
        antutuScore: 1450000,
        geekbenchSingle: 1850,
        geekbenchMulti: 5400,
        tier: "UPPER_MID",
      },
    });
  }

  let matchedSensor = null;
  let sensorMatchedCanonical = true;
  if (extracted.mainSensorRawName) {
    const allSensors = await prisma.cameraSensorMaster.findMany();
    const sensorNorm = extracted.mainSensorRawName.toLowerCase().replace(/[-\s]/g, "");
    matchedSensor =
      allSensors.find((s) =>
        s.name.toLowerCase().replace(/[-\s]/g, "").includes(sensorNorm)
      ) || null;

    if (!matchedSensor) {
      sensorMatchedCanonical = false;
      const sensorSlug = slugify(extracted.mainSensorRawName);
      matchedSensor = await prisma.cameraSensorMaster.upsert({
        where: { slug: sensorSlug },
        update: {},
        create: {
          slug: sensorSlug,
          name: extracted.mainSensorRawName,
          brand: extracted.mainSensorRawName.split(" ")[0] || "Sony",
          sizeInches: 0.64,
          pixelSizeUm: 1.0,
          resolutionMp: extracted.mainCameraMp || 50,
        },
      });
    }
  }

  const warnings = detectGuardrailWarnings(
    rawText,
    extracted,
    socMatchedCanonical,
    sensorMatchedCanonical
  );

  const scores = calculateSpecScores({
    displayType: extracted.displayType,
    refreshRateHz: extracted.refreshRateHz,
    isLtpo: extracted.isLtpo,
    peakBrightnessNits: extracted.peakBrightnessNits,
    displayPpi: extracted.displayPpi,
    screenProtection: extracted.screenProtection,
    antutuScore: matchedSoc.antutuScore,
    geekbenchMulti: matchedSoc.geekbenchMulti,
    processNm: matchedSoc.processNm,
    ramType: extracted.ramType,
    storageType: extracted.storageType,
    mainCameraMp: extracted.mainCameraMp,
    mainCameraOis: extracted.mainCameraOis,
    mainSensorSizeInches: matchedSensor?.sizeInches ?? 0.64,
    ultrawideCameraMp: extracted.ultrawideCameraMp,
    telephotoCameraMp: extracted.telephotoCameraMp,
    telephotoZoomOptical: extracted.telephotoZoomOptical,
    rearVideoMax: extracted.rearVideoMax,
    frontCameraMp: extracted.frontCameraMp,
    frontCameraAutofocus: extracted.frontCameraAutofocus,
    batteryMah: extracted.batteryMah,
    batteryChemistry: extracted.batteryChemistry,
    chargingWatt: extracted.chargingWatt,
    wirelessChargingWatt: extracted.wirelessChargingWatt,
    lowestPriceInr: extracted.basePriceInr,
    ipRating: extracted.ipRating,
    osUpdateYears: extracted.osUpdateYears,
  });

  const baseSlug = slugify(extracted.name) || `device-${Date.now()}`;
  const existing = await prisma.device.findUnique({ where: { slug: baseSlug } });
  const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const created = await prisma.device.create({
    data: {
      slug: finalSlug,
      name: extracted.name,
      brand: extracted.brand,
      status: "DRAFT",
      launchDate: extracted.launchDate,
      os: extracted.os,
      osUpdateYears: extracted.osUpdateYears,
      securityUpdateYears: extracted.securityUpdateYears,
      displaySizeInches: extracted.displaySizeInches,
      displayResolution: extracted.displayResolution,
      displayPpi: extracted.displayPpi,
      displayType: extracted.displayType,
      refreshRateHz: extracted.refreshRateHz,
      isLtpo: extracted.isLtpo,
      peakBrightnessNits: extracted.peakBrightnessNits,
      hdrSupport: extracted.hdrSupport,
      screenProtection: extracted.screenProtection,
      socId: matchedSoc.id,
      ramType: extracted.ramType,
      storageType: extracted.storageType,
      expandableStorage: extracted.expandableStorage,
      mainCameraMp: extracted.mainCameraMp,
      mainCameraAperture: extracted.mainCameraAperture,
      mainCameraOis: extracted.mainCameraOis,
      mainSensorId: matchedSensor?.id ?? null,
      ultrawideCameraMp: extracted.ultrawideCameraMp,
      telephotoCameraMp: extracted.telephotoCameraMp,
      telephotoZoomOptical: extracted.telephotoZoomOptical,
      rearVideoMax: extracted.rearVideoMax,
      frontCameraMp: extracted.frontCameraMp,
      frontCameraAutofocus: extracted.frontCameraAutofocus,
      frontVideoMax: extracted.frontVideoMax,
      batteryMah: extracted.batteryMah,
      batteryChemistry: extracted.batteryChemistry,
      chargingWatt: extracted.chargingWatt,
      wirelessChargingWatt: extracted.wirelessChargingWatt,
      chargerInBox: extracted.chargerInBox,
      wifiVersion: extracted.wifiVersion,
      bluetoothVersion: extracted.bluetoothVersion,
      hasNfc: extracted.hasNfc,
      hasIrBlaster: extracted.hasIrBlaster,
      ipRating: extracted.ipRating,
      weightGrams: extracted.weightGrams,
      thicknessMm: extracted.thicknessMm,
      frameMaterial: extracted.frameMaterial,
      backMaterial: extracted.backMaterial,
      fingerprintType: extracted.fingerprintType,
      ...scores,
      rawIngestionSource: JSON.stringify({
        rawText,
        warnings,
        mode,
      }),
      variants: {
        create: [
          {
            ramGb: extracted.baseRamGb,
            storageGb: extracted.baseStorageGb,
            skuLabel: `${extracted.baseRamGb}GB RAM + ${extracted.baseStorageGb}GB Storage`,
            offers: {
              create: [
                {
                  merchantName: extracted.merchantName || "Amazon.in",
                  priceInr: extracted.basePriceInr,
                  mrpInr: extracted.mrpInr || extracted.basePriceInr + 3000,
                  bankOfferText: extracted.bankOfferText,
                  affiliateUrl: `https://speclens.in/out/${finalSlug}`,
                },
              ],
            },
          },
        ],
      },
      editorialReview: {
        create: {
          headline: extracted.headline,
          prosJson: JSON.stringify(extracted.pros),
          consJson: JSON.stringify(extracted.cons),
          verdict: extracted.verdict,
        },
      },
    },
  });

  return {
    deviceId: created.id,
    slug: created.slug,
    name: created.name,
    mode,
    fallbackReason,
    matchedSoc: matchedSoc.name,
    matchedSensor: matchedSensor?.name ?? "Standard / Unspecified",
    warnings,
    scores,
    draftItem: {
      id: created.id,
      slug: created.slug,
      name: created.name,
      brand: created.brand,
      os: created.os,
      displaySizeInches: created.displaySizeInches,
      displayType: created.displayType,
      refreshRateHz: created.refreshRateHz,
      socName: matchedSoc.name,
      sensorName: matchedSensor?.name ?? "Standard",
      mainCameraMp: created.mainCameraMp,
      mainCameraOis: created.mainCameraOis,
      telephotoCameraMp: created.telephotoCameraMp,
      batteryMah: created.batteryMah,
      chargingWatt: created.chargingWatt,
      ipRating: created.ipRating,
      priceInr: extracted.basePriceInr,
      scoreOverall: scores.scoreOverall,
      warnings,
      mode,
      extracted,
      socId: matchedSoc.id,
      sensorId: matchedSensor?.id ?? null,
    },
  };
}
