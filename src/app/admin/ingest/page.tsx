import { prisma } from "@/lib/prisma";
import { IngestStagingClient, DraftDeviceItem } from "@/components/IngestStagingClient";

export default async function AdminIngestPage() {
  const drafts = await prisma.device.findMany({
    where: { status: "DRAFT" },
    include: {
      soc: true,
      mainSensor: true,
      variants: {
        include: { offers: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serializedDrafts: DraftDeviceItem[] = drafts.map((d) => {
    let warnings: string[] = [];
    let mode = "UNKNOWN";
    if (d.rawIngestionSource) {
      try {
        const parsed = JSON.parse(d.rawIngestionSource);
        warnings = Array.isArray(parsed.warnings) ? parsed.warnings : [];
        mode = parsed.mode || "UNKNOWN";
      } catch {
        warnings = [];
      }
    }

    return {
      id: d.id,
      slug: d.slug,
      name: d.name,
      brand: d.brand,
      os: d.os,
      displaySizeInches: d.displaySizeInches,
      displayType: d.displayType,
      refreshRateHz: d.refreshRateHz,
      socName: d.soc.name,
      sensorName: d.mainSensor?.name ?? "Standard",
      mainCameraMp: d.mainCameraMp,
      mainCameraOis: d.mainCameraOis,
      telephotoCameraMp: d.telephotoCameraMp,
      batteryMah: d.batteryMah,
      chargingWatt: d.chargingWatt,
      ipRating: d.ipRating,
      priceInr: d.variants[0]?.offers[0]?.priceInr ?? 34999,
      scoreOverall: d.scoreOverall,
      warnings,
      mode,
    };
  });

  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== "your_gemini_api_key_here"
  );

  return (
    <IngestStagingClient
      initialDrafts={serializedDrafts}
      hasGeminiKey={hasGeminiKey}
    />
  );
}
