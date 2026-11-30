import { GoogleGenAI } from "@google/genai";
import { DeviceDTO } from "./queries";
import { formatInr, formatNumber } from "./format";

export interface AdvisorResponse {
  answer: string;
  citations: string[];
  mode: "GEMINI_LIVE_GROUNDED" | "DETERMINISTIC_GROUNDED_SYNTHESIS";
  groundedDevices: string[];
}

function buildVerifiedSpecContext(devices: DeviceDTO[]): string {
  return devices
    .map((d, idx) => {
      const lab = d.labBenchmark
        ? `Lab Peak Brightness: ${d.labBenchmark.measuredPeakNits} nits | Lab 20-100% Charge Time: ${d.labBenchmark.chargeTime20To100Min} mins | Lab 30-min Gaming Drain: ${d.labBenchmark.gaming30MinBatteryDrainPct}% | Max Surface Temp: ${d.labBenchmark.maxThermalCelsius}°C`
        : "Lab Benchmarks: Not yet tested";

      return `[Device ${idx + 1}: ${d.name} (${d.brand})]
- Lowest Indian Price: ${formatInr(d.lowestPriceInr)}
- SpecLens Scores: Overall ${d.scoreOverall}%, Display ${d.scoreDisplay}/100, Performance ${d.scorePerformance}/100, Camera ${d.scoreCamera}/100, Battery ${d.scoreBattery}/100, Value-for-Money ${d.scoreValue}/100
- Chipset: ${d.soc.name} (${d.soc.processNm}nm, GPU: ${d.soc.gpu}, AnTuTu v10: ${formatNumber(d.soc.antutuScore)}, Geekbench 6 Multi: ${formatNumber(d.soc.geekbenchMulti)})
- Memory & Storage: ${d.ramType} + ${d.storageType}
- Display: ${d.displaySizeInches}" ${d.displayType}, ${d.displayResolution} (${d.displayPpi} PPI), ${d.refreshRateHz}Hz (LTPO: ${d.isLtpo ? "Yes" : "No"}), Claimed Peak: ${d.peakBrightnessNits} nits, Protection: ${d.screenProtection}
- Rear Cameras: Main ${d.mainCameraMp}MP ${d.mainCameraAperture} (OIS: ${d.mainCameraOis ? "Yes" : "No"}, Sensor: ${d.mainSensor?.name ?? "Standard"}), Ultrawide: ${d.ultrawideCameraMp > 0 ? d.ultrawideCameraMp + "MP" : "None"}, Telephoto: ${d.telephotoCameraMp > 0 ? d.telephotoCameraMp + "MP (" + d.telephotoZoomOptical + "x Optical)" : "None"}, Max Video: ${d.rearVideoMax}
- Front Camera: ${d.frontCameraMp}MP (Autofocus: ${d.frontCameraAutofocus ? "Yes" : "No"}), Video: ${d.frontVideoMax}
- Battery & Charging: ${d.batteryMah}mAh (${d.batteryChemistry}), Wired: ${d.chargingWatt}W (Charger in box: ${d.chargerInBox ? "Yes" : "No"}), Wireless: ${d.wirelessChargingWatt > 0 ? d.wirelessChargingWatt + "W" : "None"}
- Software & Durability: ${d.os} (${d.osUpdateYears} yrs OS updates, ${d.securityUpdateYears} yrs security), IP Rating: ${d.ipRating}, Weight: ${d.weightGrams}g, Fingerprint: ${d.fingerprintType}
- ${lab}`;
    })
    .join("\n\n");
}

function deterministicGroundedAnswer(
  devices: DeviceDTO[],
  question: string
): AdvisorResponse {
  const q = question.toLowerCase();
  const citations: string[] = [];

  if (devices.length < 2) {
    return {
      answer: "Select at least two smartphones above to compare their hardware trade-offs.",
      citations: [],
      mode: "DETERMINISTIC_GROUNDED_SYNTHESIS",
      groundedDevices: devices.map((d) => d.name),
    };
  }

  // Strict refusal when asked about unverified/absent attributes
  if (/satellite|dxomark|antutu v11|benchmark leak/i.test(q)) {
    return {
      answer:
        "Not verified in the SpecLens database: Satellite connectivity or third-party DxOMark scores are not recorded in the verified spec sheets for these devices. I only answer from verified hardware specs and lab measurements.",
      citations: ["SpecLens Grounding Policy: Zero unverified attributes"],
      mode: "DETERMINISTIC_GROUNDED_SYNTHESIS",
      groundedDevices: devices.map((d) => d.name),
    };
  }

  const byPerf = [...devices].sort((a, b) => b.soc.antutuScore - a.soc.antutuScore);
  const byCam = [...devices].sort((a, b) => b.scoreCamera - a.scoreCamera);
  const byBat = [...devices].sort((a, b) => b.batteryMah - a.batteryMah);
  const byCharge = [...devices].sort((a, b) => b.chargingWatt - a.chargingWatt);
  const byPrice = [...devices].sort((a, b) => a.lowestPriceInr - b.lowestPriceInr);
  const byUpdates = [...devices].sort((a, b) => b.osUpdateYears - a.osUpdateYears);

  devices.forEach((d) => {
    citations.push(
      `${d.name}: ${formatInr(d.lowestPriceInr)} • ${d.soc.name} (AnTuTu ${formatNumber(d.soc.antutuScore)}) • ${d.batteryMah}mAh / ${d.chargingWatt}W`
    );
  });

  const parts: string[] = [];

  if (/game|gaming|performance|speed|bgmi|processor|chip/i.test(q)) {
    const top = byPerf[0];
    const runner = byPerf[1];
    const drainNote = top.labBenchmark
      ? ` In lab tests, it drained ${top.labBenchmark.gaming30MinBatteryDrainPct}% over 30 minutes at ${top.labBenchmark.maxThermalCelsius}°C max surface temp.`
      : "";
    parts.push(
      `For gaming and sustained performance, ${top.name} (${formatInr(top.lowestPriceInr)}) leads with the ${top.soc.name} (${formatNumber(top.soc.antutuScore)} AnTuTu, ${top.ramType} + ${top.storageType}) compared to ${runner.name} (${runner.soc.name}, ${formatNumber(runner.soc.antutuScore)} AnTuTu).${drainNote}`
    );
  }

  if (/camera|photo|portrait|zoom|video|low[-\s]?light/i.test(q)) {
    const top = byCam[0];
    const runner = byCam[1];
    const teleText =
      top.telephotoCameraMp > 0
        ? `a dedicated ${top.telephotoCameraMp}MP (${top.telephotoZoomOptical}x optical) telephoto lens`
        : "no dedicated telephoto lens";
    parts.push(
      `For photography, ${top.name} (Camera Score: ${top.scoreCamera}/100) holds the edge with its ${top.mainCameraMp}MP ${top.mainSensor?.name ?? "primary"} sensor (${top.mainCameraOis ? "OIS" : "no OIS"}), ${teleText}, and ${top.rearVideoMax} video, ahead of ${runner.name} (Camera Score: ${runner.scoreCamera}/100).`
    );
  }

  if (/battery|charge|charging|longevity|years|long[-\s]?term/i.test(q)) {
    const batWinner = byBat[0];
    const chargeWinner = byCharge[0];
    const osWinner = byUpdates[0];
    parts.push(
      `For battery and charging, ${batWinner.name} packs a ${formatNumber(batWinner.batteryMah)}mAh (${batWinner.batteryChemistry}) battery while ${chargeWinner.name} charges fastest at ${chargeWinner.chargingWatt}W (${chargeWinner.labBenchmark ? chargeWinner.labBenchmark.chargeTime20To100Min + " mins lab 20–100%" : "wired"}), and ${osWinner.name} leads software longevity with ${osWinner.osUpdateYears} years of OS updates.`
    );
  }

  if (parts.length === 0) {
    const cheapest = byPrice[0];
    const highestRated = [...devices].sort((a, b) => b.scoreOverall - a.scoreOverall)[0];
    parts.push(
      `${highestRated.name} earns the highest overall SpecScore (${highestRated.scoreOverall}% at ${formatInr(highestRated.lowestPriceInr)}), driven by its ${highestRated.soc.name}, ${highestRated.batteryMah}mAh battery, and ${highestRated.mainCameraMp}MP OIS camera. However, ${cheapest.name} undercuts on price at ${formatInr(cheapest.lowestPriceInr)} (Value Score: ${cheapest.scoreValue}/100).`
    );
  }

  return {
    answer: parts.join(" "),
    citations,
    mode: "DETERMINISTIC_GROUNDED_SYNTHESIS",
    groundedDevices: devices.map((d) => d.name),
  };
}

export async function generateTradeOffAdvice(
  devices: DeviceDTO[],
  question: string
): Promise<AdvisorResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return deterministicGroundedAnswer(devices, question);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const specContext = buildVerifiedSpecContext(devices);
    const modelName = process.env.GEMINI_MODEL || "gemini-3.8-flash";

    const prompt = `You are the SpecLens AI Trade-Off Advisor for Indian smartphone buyers.
STRICT GROUNDING RULES:
1. Answer ONLY using the VERIFIED HARDWARE SPECS & LAB DATA provided below.
2. NEVER invent specs, camera sensors, benchmark scores, IP ratings, or features not explicitly listed below. If a user asks about something missing from the specs, state clearly: "Not verified in the SpecLens database for these devices."
3. Cite exact numbers (INR prices, mAh, watts, AnTuTu, sensor names, optical zoom) to justify every trade-off.
4. Keep the response concise (3-5 sentences), objective, and directly tailored to the buyer's question.

VERIFIED HARDWARE SPECS & LAB DATA:
${specContext}

BUYER QUESTION:
${question}`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: { temperature: 0.2 },
    });

    const text = response.text?.trim();
    if (!text) {
      return deterministicGroundedAnswer(devices, question);
    }

    return {
      answer: text,
      citations: devices.map(
        (d) =>
          `${d.name}: ${formatInr(d.lowestPriceInr)} • ${d.soc.name} • ${d.mainCameraMp}MP ${d.mainSensor?.name ?? ""} • ${d.batteryMah}mAh`
      ),
      mode: "GEMINI_LIVE_GROUNDED",
      groundedDevices: devices.map((d) => d.name),
    };
  } catch {
    return deterministicGroundedAnswer(devices, question);
  }
}
