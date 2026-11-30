import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateSpecScores } from "@/lib/scoring";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (body.action === "REJECT") {
      await prisma.device.delete({ where: { id } });
      return NextResponse.json({ ok: true, status: "DELETED" });
    }

    const existing = await prisma.device.findUnique({
      where: { id },
      include: {
        soc: true,
        mainSensor: true,
        variants: { include: { offers: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Draft device not found" }, { status: 404 });
    }

    const updatedName =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim()
        : existing.name;
    const updatedBattery = Number(body.batteryMah) || existing.batteryMah;
    const updatedCharging = Number(body.chargingWatt) || existing.chargingWatt;
    const updatedPrice =
      Number(body.priceInr) || existing.variants[0]?.offers[0]?.priceInr || 39999;

    const firstOffer = existing.variants[0]?.offers[0];
    if (firstOffer && updatedPrice !== firstOffer.priceInr) {
      await prisma.merchantOffer.update({
        where: { id: firstOffer.id },
        data: { priceInr: updatedPrice },
      });
    }

    const scores = calculateSpecScores({
      displayType: existing.displayType,
      refreshRateHz: existing.refreshRateHz,
      isLtpo: existing.isLtpo,
      peakBrightnessNits: existing.peakBrightnessNits,
      displayPpi: existing.displayPpi,
      screenProtection: existing.screenProtection,
      antutuScore: existing.soc.antutuScore,
      geekbenchMulti: existing.soc.geekbenchMulti,
      processNm: existing.soc.processNm,
      ramType: existing.ramType,
      storageType: existing.storageType,
      mainCameraMp: existing.mainCameraMp,
      mainCameraOis: existing.mainCameraOis,
      mainSensorSizeInches: existing.mainSensor?.sizeInches ?? null,
      ultrawideCameraMp: existing.ultrawideCameraMp,
      telephotoCameraMp: existing.telephotoCameraMp,
      telephotoZoomOptical: existing.telephotoZoomOptical,
      rearVideoMax: existing.rearVideoMax,
      frontCameraMp: existing.frontCameraMp,
      frontCameraAutofocus: existing.frontCameraAutofocus,
      batteryMah: updatedBattery,
      batteryChemistry: existing.batteryChemistry,
      chargingWatt: updatedCharging,
      wirelessChargingWatt: existing.wirelessChargingWatt,
      lowestPriceInr: updatedPrice,
      ipRating: existing.ipRating,
      osUpdateYears: existing.osUpdateYears,
    });

    const published = await prisma.device.update({
      where: { id },
      data: {
        name: updatedName,
        batteryMah: updatedBattery,
        chargingWatt: updatedCharging,
        status: "PUBLISHED",
        ...scores,
      },
    });

    return NextResponse.json({ ok: true, device: published });
  } catch (error: any) {
    console.error("Approval error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to approve device" },
      { status: 500 }
    );
  }
}
