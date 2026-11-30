import { prisma } from "./prisma";

export interface OfferDTO {
  id: string;
  merchantName: string;
  priceInr: number;
  mrpInr: number;
  bankOfferText: string | null;
  inStock: boolean;
  affiliateUrl: string;
}

export interface VariantDTO {
  id: string;
  ramGb: number;
  storageGb: number;
  skuLabel: string;
  offers: OfferDTO[];
}

export interface DeviceDTO {
  id: string;
  slug: string;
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
  ramType: string;
  storageType: string;
  expandableStorage: boolean;
  mainCameraMp: number;
  mainCameraAperture: string;
  mainCameraOis: boolean;
  ultrawideCameraMp: number;
  telephotoCameraMp: number;
  telephotoZoomOptical: number;
  macroOrDepthMp: number;
  rearVideoMax: string;
  frontCameraMp: number;
  frontCameraAutofocus: boolean;
  frontVideoMax: string;
  batteryMah: number;
  batteryChemistry: string;
  chargingWatt: number;
  wirelessChargingWatt: number;
  reverseChargingWatt: number;
  chargerInBox: boolean;
  has5g: boolean;
  wifiVersion: string;
  bluetoothVersion: string;
  hasNfc: boolean;
  hasIrBlaster: boolean;
  stereoSpeakers: boolean;
  headphoneJack: boolean;
  ipRating: string;
  weightGrams: number;
  thicknessMm: number;
  frameMaterial: string;
  backMaterial: string;
  fingerprintType: string;
  scoreOverall: number;
  scoreDisplay: number;
  scorePerformance: number;
  scoreCamera: number;
  scoreBattery: number;
  scoreValue: number;
  lowestPriceInr: number;
  soc: {
    name: string;
    brand: string;
    processNm: number;
    cpuArchitecture: string;
    gpu: string;
    antutuScore: number;
    geekbenchSingle: number;
    geekbenchMulti: number;
    tier: string;
  };
  mainSensor: {
    name: string;
    brand: string;
    sizeInches: number;
    pixelSizeUm: number;
    resolutionMp: number;
  } | null;
  variants: VariantDTO[];
  labBenchmark: {
    measuredPeakNits: number;
    gaming30MinBatteryDrainPct: number;
    chargeTime20To100Min: number;
    maxThermalCelsius: number;
    notes: string;
  } | null;
  editorialReview: {
    headline: string;
    pros: string[];
    cons: string[];
    verdict: string;
    userRatingAvg: number;
    userRatingCount: number;
  } | null;
}

function serializeDevice(d: any): DeviceDTO {
  const allPrices = d.variants.flatMap((v: any) =>
    v.offers.map((o: any) => o.priceInr)
  );
  const lowestPriceInr = allPrices.length > 0 ? Math.min(...allPrices) : 0;

  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    brand: d.brand,
    launchDate: d.launchDate,
    os: d.os,
    osUpdateYears: d.osUpdateYears,
    securityUpdateYears: d.securityUpdateYears,
    displaySizeInches: d.displaySizeInches,
    displayResolution: d.displayResolution,
    displayPpi: d.displayPpi,
    displayType: d.displayType,
    refreshRateHz: d.refreshRateHz,
    isLtpo: d.isLtpo,
    peakBrightnessNits: d.peakBrightnessNits,
    hdrSupport: d.hdrSupport,
    screenProtection: d.screenProtection,
    ramType: d.ramType,
    storageType: d.storageType,
    expandableStorage: d.expandableStorage,
    mainCameraMp: d.mainCameraMp,
    mainCameraAperture: d.mainCameraAperture,
    mainCameraOis: d.mainCameraOis,
    ultrawideCameraMp: d.ultrawideCameraMp,
    telephotoCameraMp: d.telephotoCameraMp,
    telephotoZoomOptical: d.telephotoZoomOptical,
    macroOrDepthMp: d.macroOrDepthMp,
    rearVideoMax: d.rearVideoMax,
    frontCameraMp: d.frontCameraMp,
    frontCameraAutofocus: d.frontCameraAutofocus,
    frontVideoMax: d.frontVideoMax,
    batteryMah: d.batteryMah,
    batteryChemistry: d.batteryChemistry,
    chargingWatt: d.chargingWatt,
    wirelessChargingWatt: d.wirelessChargingWatt,
    reverseChargingWatt: d.reverseChargingWatt,
    chargerInBox: d.chargerInBox,
    has5g: d.has5g,
    wifiVersion: d.wifiVersion,
    bluetoothVersion: d.bluetoothVersion,
    hasNfc: d.hasNfc,
    hasIrBlaster: d.hasIrBlaster,
    stereoSpeakers: d.stereoSpeakers,
    headphoneJack: d.headphoneJack,
    ipRating: d.ipRating,
    weightGrams: d.weightGrams,
    thicknessMm: d.thicknessMm,
    frameMaterial: d.frameMaterial,
    backMaterial: d.backMaterial,
    fingerprintType: d.fingerprintType,
    scoreOverall: d.scoreOverall,
    scoreDisplay: d.scoreDisplay,
    scorePerformance: d.scorePerformance,
    scoreCamera: d.scoreCamera,
    scoreBattery: d.scoreBattery,
    scoreValue: d.scoreValue,
    lowestPriceInr,
    soc: {
      name: d.soc.name,
      brand: d.soc.brand,
      processNm: d.soc.processNm,
      cpuArchitecture: d.soc.cpuArchitecture,
      gpu: d.soc.gpu,
      antutuScore: d.soc.antutuScore,
      geekbenchSingle: d.soc.geekbenchSingle,
      geekbenchMulti: d.soc.geekbenchMulti,
      tier: d.soc.tier,
    },
    mainSensor: d.mainSensor
      ? {
          name: d.mainSensor.name,
          brand: d.mainSensor.brand,
          sizeInches: d.mainSensor.sizeInches,
          pixelSizeUm: d.mainSensor.pixelSizeUm,
          resolutionMp: d.mainSensor.resolutionMp,
        }
      : null,
    variants: d.variants.map((v: any) => ({
      id: v.id,
      ramGb: v.ramGb,
      storageGb: v.storageGb,
      skuLabel: v.skuLabel,
      offers: v.offers.map((o: any) => ({
        id: o.id,
        merchantName: o.merchantName,
        priceInr: o.priceInr,
        mrpInr: o.mrpInr,
        bankOfferText: o.bankOfferText,
        inStock: o.inStock,
        affiliateUrl: o.affiliateUrl,
      })),
    })),
    labBenchmark: d.labBenchmark
      ? {
          measuredPeakNits: d.labBenchmark.measuredPeakNits,
          gaming30MinBatteryDrainPct: d.labBenchmark.gaming30MinBatteryDrainPct,
          chargeTime20To100Min: d.labBenchmark.chargeTime20To100Min,
          maxThermalCelsius: d.labBenchmark.maxThermalCelsius,
          notes: d.labBenchmark.notes,
        }
      : null,
    editorialReview: d.editorialReview
      ? {
          headline: d.editorialReview.headline,
          pros: JSON.parse(d.editorialReview.prosJson),
          cons: JSON.parse(d.editorialReview.consJson),
          verdict: d.editorialReview.verdict,
          userRatingAvg: d.editorialReview.userRatingAvg,
          userRatingCount: d.editorialReview.userRatingCount,
        }
      : null,
  };
}

const fullInclude = {
  soc: true,
  mainSensor: true,
  variants: {
    orderBy: { ramGb: "asc" as const },
    include: {
      offers: {
        orderBy: { priceInr: "asc" as const },
      },
    },
  },
  labBenchmark: true,
  editorialReview: true,
};

export async function getAllPublishedDevices(): Promise<DeviceDTO[]> {
  const devices = await prisma.device.findMany({
    where: { status: "PUBLISHED" },
    include: fullInclude,
    orderBy: { scoreOverall: "desc" },
  });
  return devices.map(serializeDevice);
}

export async function getDeviceBySlug(slug: string): Promise<DeviceDTO | null> {
  const device = await prisma.device.findUnique({
    where: { slug },
    include: fullInclude,
  });
  return device ? serializeDevice(device) : null;
}

export async function getDevicesBySlugs(slugs: string[]): Promise<DeviceDTO[]> {
  if (slugs.length === 0) return [];
  const devices = await prisma.device.findMany({
    where: { slug: { in: slugs } },
    include: fullInclude,
  });
  const map = new Map(devices.map((d) => [d.slug, serializeDevice(d)]));
  return slugs.map((s) => map.get(s)).filter((d): d is DeviceDTO => Boolean(d));
}
