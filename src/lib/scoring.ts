export interface ScoringInput {
  displayType: string;
  refreshRateHz: number;
  isLtpo: boolean;
  peakBrightnessNits: number;
  displayPpi: number;
  screenProtection: string;
  antutuScore: number;
  geekbenchMulti: number;
  processNm: number;
  ramType: string;
  storageType: string;
  mainCameraMp: number;
  mainCameraOis: boolean;
  mainSensorSizeInches: number | null;
  ultrawideCameraMp: number;
  telephotoCameraMp: number;
  telephotoZoomOptical: number;
  rearVideoMax: string;
  frontCameraMp: number;
  frontCameraAutofocus: boolean;
  batteryMah: number;
  batteryChemistry: string;
  chargingWatt: number;
  wirelessChargingWatt: number;
  lowestPriceInr: number;
  ipRating: string;
  osUpdateYears: number;
}

export interface SpecScores {
  scoreDisplay: number;
  scorePerformance: number;
  scoreCamera: number;
  scoreBattery: number;
  scoreValue: number;
  scoreOverall: number;
}

const clamp = (val: number, min = 45, max = 99): number =>
  Math.round(Math.max(min, Math.min(max, val)));

export function calculateSpecScores(input: ScoringInput): SpecScores {
  let display = 52;
  if (input.displayType.includes("AMOLED") || input.displayType.includes("OLED")) display += 14;
  if (input.isLtpo) display += 7;
  if (input.refreshRateHz >= 144) display += 8;
  else if (input.refreshRateHz >= 120) display += 6;
  display += Math.min(10, (input.peakBrightnessNits / 4500) * 10);
  if (input.displayPpi >= 500) display += 5;
  else if (input.displayPpi >= 420) display += 3;
  if (input.screenProtection.includes("Victus") || input.screenProtection.includes("Ceramic")) display += 3;
  const scoreDisplay = clamp(display);

  let perf = 45;
  perf += Math.min(34, (input.antutuScore / 2800000) * 34);
  perf += Math.min(10, (input.geekbenchMulti / 9000) * 10);
  if (input.processNm <= 3) perf += 4;
  else if (input.processNm <= 4) perf += 2;
  if (input.ramType === "LPDDR5X") perf += 3;
  if (input.storageType === "UFS 4.0") perf += 3;
  const scorePerformance = clamp(perf);

  let cam = 46;
  const sensorSize = input.mainSensorSizeInches ?? 0.5;
  cam += Math.min(18, (sensorSize / 1.0) * 18);
  if (input.mainCameraOis) cam += 8;
  if (input.ultrawideCameraMp >= 48) cam += 7;
  else if (input.ultrawideCameraMp >= 12) cam += 5;
  else if (input.ultrawideCameraMp >= 8) cam += 2;
  if (input.telephotoCameraMp >= 48) cam += 11;
  else if (input.telephotoCameraMp >= 10) cam += 8;
  if (input.telephotoZoomOptical >= 3) cam += 2;
  if (input.rearVideoMax.includes("8K") || input.rearVideoMax.includes("4K @ 60")) cam += 3;
  if (input.frontCameraAutofocus) cam += 2;
  const scoreCamera = clamp(cam);

  let bat = 48;
  bat += Math.min(24, Math.max(0, ((input.batteryMah - 4200) / 2300) * 24));
  if (input.batteryChemistry === "Silicon-Carbon") bat += 4;
  bat += Math.min(16, (input.chargingWatt / 120) * 16);
  if (input.wirelessChargingWatt >= 30) bat += 5;
  else if (input.wirelessChargingWatt > 0) bat += 3;
  const scoreBattery = clamp(bat);

  const hardwareComposite =
    scoreDisplay * 0.22 +
    scorePerformance * 0.28 +
    scoreCamera * 0.28 +
    scoreBattery * 0.22;

  const expectedHardwareForPrice =
    input.lowestPriceInr <= 20000
      ? 67
      : input.lowestPriceInr <= 30000
      ? 74
      : input.lowestPriceInr <= 45000
      ? 81
      : input.lowestPriceInr <= 65000
      ? 86
      : 90;

  let vfm = 80 + (hardwareComposite - expectedHardwareForPrice) * 1.6;
  if (input.ipRating === "IP68" || input.ipRating === "IP69") vfm += 2;
  if (input.osUpdateYears >= 4) vfm += 2;
  const scoreValue = clamp(vfm);

  const scoreOverall = clamp(
    scoreDisplay * 0.2 +
      scorePerformance * 0.25 +
      scoreCamera * 0.25 +
      scoreBattery * 0.18 +
      scoreValue * 0.12
  );

  return {
    scoreDisplay,
    scorePerformance,
    scoreCamera,
    scoreBattery,
    scoreValue,
    scoreOverall,
  };
}