import { NextResponse } from "next/server";
import { ingestRawDeviceSpec } from "@/lib/ingestion";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawText = typeof body.rawText === "string" ? body.rawText.trim() : "";

    if (rawText.length < 25) {
      return NextResponse.json(
        { error: "Please paste at least a short paragraph of device specs or press release text." },
        { status: 400 }
      );
    }

    const result = await ingestRawDeviceSpec(rawText);
    return NextResponse.json({ ok: true, result });
  } catch (error: any) {
    console.error("Ingestion error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to extract device specifications." },
      { status: 500 }
    );
  }
}
