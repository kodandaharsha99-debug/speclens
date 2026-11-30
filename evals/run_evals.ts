import { prisma } from "../src/lib/prisma";
import { calculateSpecScores } from "../src/lib/scoring";
import { ingestRawDeviceSpec } from "../src/lib/ingestion";
import { getDevicesBySlugs } from "../src/lib/queries";
import { generateTradeOffAdvice } from "../src/lib/advisor";

interface EvalCaseResult {
  suite: string;
  name: string;
  passed: boolean;
  detail: string;
}

async function runAllEvals() {
  const results: EvalCaseResult[] = [];

  const record = (suite: string, name: string, passed: boolean, detail: string) => {
    results.push({ suite, name, passed, detail });
  };

  // SUITE 1: AI Spec Ingestion & Regional Variant Trap Detection
  const multiRegionPressRelease = `
    EvalTest Phone X1 launched in India at ₹48,999 on Amazon.in.
    Powered by Qualcomm Snapdragon 8 Gen 3 with LPDDR5X and UFS 4.0.
    Features a 6.78-inch 1.5K 120Hz LTPO AMOLED display and 50MP Sony LYT-700C OIS main camera.
    Note: While the China variant ships with a 6500mAh battery, the Indian retail unit packs a 5800mAh Silicon-Carbon battery with 100W charging and IP68 rating.
  `;

  const ingested = await ingestRawDeviceSpec(multiRegionPressRelease);
  try {
    record(
      "1. Ingestion & Guardrails",
      "Staged as DRAFT (never auto-published)",
      (await prisma.device.findUnique({ where: { id: ingested.deviceId } }))?.status === "DRAFT",
      `Status = DRAFT for ${ingested.name}`
    );

    record(
      "1. Ingestion & Guardrails",
      "Canonical SoC Entity Resolution",
      ingested.matchedSoc === "Qualcomm Snapdragon 8 Gen 3",
      `Resolved to "${ingested.matchedSoc}"`
    );

    record(
      "1. Ingestion & Guardrails",
      "Canonical Camera Sensor Resolution",
      ingested.matchedSensor === "Sony LYT-700C",
      `Resolved to "${ingested.matchedSensor}"`
    );

    const caughtRegionalBatteryWarning = ingested.warnings.some((w) =>
      w.includes("Regional Variant Risk")
    );
    record(
      "1. Ingestion & Guardrails",
      "Regional Variant Battery Mismatch Flagged",
      caughtRegionalBatteryWarning,
      caughtRegionalBatteryWarning
        ? "Flagged 6500mAh vs 5800mAh regional conflict"
        : `Warnings: ${ingested.warnings.join("; ")}`
    );
  } finally {
    await prisma.device.delete({ where: { id: ingested.deviceId } }).catch(() => {});
  }

  // SUITE 2: Deterministic Scoring Monotonicity
  const flagshipScores = calculateSpecScores({
    displayType: "LTPO 4.1 AMOLED",
    refreshRateHz: 120,
    isLtpo: true,
    peakBrightnessNits: 4500,
    displayPpi: 510,
    screenProtection: "Ceramic Guard",
    antutuScore: 2780000,
    geekbenchMulti: 9450,
    processNm: 3,
    ramType: "LPDDR5X",
    storageType: "UFS 4.0",
    mainCameraMp: 50,
    mainCameraOis: true,
    mainSensorSizeInches: 0.71,
    ultrawideCameraMp: 50,
    telephotoCameraMp: 50,
    telephotoZoomOptical: 3.0,
    rearVideoMax: "8K @ 30fps",
    frontCameraMp: 32,
    frontCameraAutofocus: false,
    batteryMah: 6000,
    batteryChemistry: "Silicon-Carbon",
    chargingWatt: 100,
    wirelessChargingWatt: 50,
    lowestPriceInr: 69999,
    ipRating: "IP68 / IP69",
    osUpdateYears: 4,
  });

  const budgetScores = calculateSpecScores({
    displayType: "Super AMOLED",
    refreshRateHz: 120,
    isLtpo: false,
    peakBrightnessNits: 2000,
    displayPpi: 395,
    screenProtection: "Dragontrail Pro",
    antutuScore: 675000,
    geekbenchMulti: 2950,
    processNm: 4,
    ramType: "LPDDR4X",
    storageType: "UFS 2.2",
    mainCameraMp: 50,
    mainCameraOis: false,
    mainSensorSizeInches: 0.51,
    ultrawideCameraMp: 0,
    telephotoCameraMp: 0,
    telephotoZoomOptical: 0,
    rearVideoMax: "4K @ 30fps",
    frontCameraMp: 16,
    frontCameraAutofocus: false,
    batteryMah: 5000,
    batteryChemistry: "Li-Po",
    chargingWatt: 33,
    wirelessChargingWatt: 0,
    lowestPriceInr: 15999,
    ipRating: "IP52",
    osUpdateYears: 2,
  });

  record(
    "2. Deterministic Scoring",
    "Hardware Score Monotonicity (Flagship > Budget)",
    flagshipScores.scorePerformance > budgetScores.scorePerformance &&
      flagshipScores.scoreCamera > budgetScores.scoreCamera,
    `Perf ${flagshipScores.scorePerformance} vs ${budgetScores.scorePerformance}, Cam ${flagshipScores.scoreCamera} vs ${budgetScores.scoreCamera}`
  );

  // SUITE 3: Grounded AI Trade-Off Advisor & Refusal Discipline
  const pair = await getDevicesBySlugs(["oneplus-13", "iqoo-13"]);
  if (pair.length === 2) {
    const gamingAdvice = await generateTradeOffAdvice(
      pair,
      "Which phone has faster charging and better gaming value?"
    );
    const mentionsVerifiedWatts =
      gamingAdvice.answer.includes("120W") || gamingAdvice.answer.includes("100W");

    record(
      "3. Grounded Advisor",
      "Cites Verified Hardware Numbers (100W / 120W)",
      mentionsVerifiedWatts && gamingAdvice.citations.length === 2,
      `Mode: ${gamingAdvice.mode}, Citations: ${gamingAdvice.citations.length}`
    );

    const refusalAdvice = await generateTradeOffAdvice(
      pair,
      "Which one has better satellite calling and DxOMark camera score?"
    );
    const properlyRefused = /not verified|not recorded/i.test(refusalAdvice.answer);

    record(
      "3. Grounded Advisor",
      "Refuses Unverified Attributes (Satellite / DxOMark)",
      properlyRefused,
      properlyRefused
        ? "Properly refused unverified attributes"
        : `Unexpected output: ${refusalAdvice.answer.slice(0, 80)}`
    );
  }

  console.log("\n=== SPECLENS GOLDEN DATASET EVAL SCORECARD ===\n");
  let passedCount = 0;
  for (const r of results) {
    if (r.passed) passedCount++;
    const badge = r.passed ? "PASS" : "FAIL";
    console.log(`[${badge}] ${r.suite} | ${r.name}\n       -> ${r.detail}`);
  }
  console.log(
    `\nSummary: ${passedCount}/${results.length} eval assertions passed (${Math.round(
      (passedCount / results.length) * 100
    )}%).\n`
  );

  await prisma.$disconnect();
  if (passedCount !== results.length) {
    process.exit(1);
  }
}

runAllEvals().catch((err) => {
  console.error(err);
  process.exit(1);
});
