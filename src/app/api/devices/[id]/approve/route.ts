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
      await prisma.device.deleteMany({ where: { id } });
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

    if (!existing && body.draftFallback?.extracted) {
      const fb = body.draftFallback;
      const ext = fb.extracted;
      const validSoc =
        (fb.socId && (await prisma.socMaster.findUnique({ where: { id: fb.socId } }))) ||
        (await prisma.socMaster.findFirst());
      if (!validSoc) {
        return NextResponse.json({ error: "No SoC master records found" }, { status: 500 });
      }
      const validSensor = fb.sensorId
        ? await prisma.cameraSensorMaster.findUnique({ where: { id: fb.sensorId } })
        : null;

      const updatedName =
        typeof body.name === "string" && body.name.trim() ? body.name.trim() : ext.name;
      const updatedBattery = Number(body.batteryMah) || ext.batteryMah;
      const updatedCharging = Number(body.chargingWatt) || ext.chargingWatt;
      const updatedPrice = Number(body.priceInr) || ext.basePriceInr || 39999;

      const scores = calculateSpecScores({
        displayType: ext.displayType,
        refreshRateHz: ext.refreshRateHz,
        isLtpo: ext.isLtpo,
        peakBrightnessNits: ext.peakBrightnessNits,
        displayPpi: ext.displayPpi,
        screenProtection: ext.screenProtection,
        antutuScore: validSoc.antutuScore,
        geekbenchMulti: validSoc.geekbenchMulti,
        processNm: validSoc.processNm,
        ramType: ext.ramType,
        storageType: ext.storageType,
        mainCameraMp: ext.mainCameraMp,
        mainCameraOis: ext.mainCameraOis,
        mainSensorSizeInches: validSensor?.sizeInches ?? 0.64,
        ultrawideCameraMp: ext.ultrawideCameraMp,
        telephotoCameraMp: ext.telephotoCameraMp,
        telephotoZoomOptical: ext.telephotoZoomOptical,
        rearVideoMax: ext.rearVideoMax,
        frontCameraMp: ext.frontCameraMp,
        frontCameraAutofocus: ext.frontCameraAutofocus,
        batteryMah: updatedBattery,
        batteryChemistry: ext.batteryChemistry,
        chargingWatt: updatedCharging,
        wirelessChargingWatt: ext.wirelessChargingWatt,
        lowestPriceInr: updatedPrice,
        ipRating: ext.ipRating,
        osUpdateYears: ext.osUpdateYears,
      });

      const slugBase = fb.slug || `device-${Date.now()}`;
      const slugExists = await prisma.device.findUnique({ where: { slug: slugBase } });
      const finalSlug = slugExists ? `${slugBase}-${Date.now().toString().slice(-4)}` : slugBase;

      const published = await prisma.device.create({
        data: {
          slug: finalSlug,
          name: updatedName,
          brand: ext.brand,
          status: "PUBLISHED",
          launchDate: ext.launchDate,
          os: ext.os,
          osUpdateYears: ext.osUpdateYears,
          securityUpdateYears: ext.securityUpdateYears,
          displaySizeInches: ext.displaySizeInches,
          displayResolution: ext.displayResolution,
          displayPpi: ext.displayPpi,
          displayType: ext.displayType,
          refreshRateHz: ext.refreshRateHz,
          isLtpo: ext.isLtpo,
          peakBrightnessNits: ext.peakBrightnessNits,
          hdrSupport: ext.hdrSupport,
          screenProtection: ext.screenProtection,
          socId: validSoc.id,
          ramType: ext.ramType,
          storageType: ext.storageType,
          expandableStorage: ext.expandableStorage,
          mainCameraMp: ext.mainCameraMp,
          mainCameraAperture: ext.mainCameraAperture,
          mainCameraOis: ext.mainCameraOis,
          mainSensorId: validSensor?.id ?? null,
          ultrawideCameraMp: ext.ultrawideCameraMp,
          telephotoCameraMp: ext.telephotoCameraMp,
          telephotoZoomOptical: ext.telephotoZoomOptical,
          rearVideoMax: ext.rearVideoMax,
          frontCameraMp: ext.frontCameraMp,
          frontCameraAutofocus: ext.frontCameraAutofocus,
          frontVideoMax: ext.frontVideoMax,
          batteryMah: updatedBattery,
          batteryChemistry: ext.batteryChemistry,
          chargingWatt: updatedCharging,
          wirelessChargingWatt: ext.wirelessChargingWatt,
          chargerInBox: ext.chargerInBox,
          wifiVersion: ext.wifiVersion,
          bluetoothVersion: ext.bluetoothVersion,
          hasNfc: ext.hasNfc,
          hasIrBlaster: ext.hasIrBlaster,
          ipRating: ext.ipRating,
          weightGrams: ext.weightGrams,
          thicknessMm: ext.thicknessMm,
          frameMaterial: ext.frameMaterial,
          backMaterial: ext.backMaterial,
          fingerprintType: ext.fingerprintType,
          ...scores,
          variants: {
            create: [
              {
                ramGb: ext.baseRamGb,
                storageGb: ext.baseStorageGb,
                skuLabel: `${ext.baseRamGb}GB RAM + ${ext.baseStorageGb}GB Storage`,
                offers: {
                  create: [
                    {
                      merchantName: ext.merchantName || "Amazon.in",
                      priceInr: updatedPrice,
                      mrpInr: ext.mrpInr || updatedPrice + 3000,
                      bankOfferText: ext.bankOfferText,
                      affiliateUrl: `https://speclens.in/out/${finalSlug}`,
                    },
                  ],
                },
              },
            ],
          },
          editorialReview: {
            create: {
              headline: ext.headline,
              prosJson: JSON.stringify(ext.pros),
              consJson: JSON.stringify(ext.cons),
              verdict: ext.verdict,
            },
          },
        },
      });

      return NextResponse.json({ ok: true, device: published });
    }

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
