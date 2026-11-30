import { NextResponse } from "next/server";
import { getDevicesBySlugs } from "@/lib/queries";
import { generateTradeOffAdvice } from "@/lib/advisor";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slugs = Array.isArray(body.slugs) ? body.slugs.slice(0, 3) : [];
    const question =
      typeof body.question === "string" ? body.question.trim() : "";

    if (slugs.length < 2) {
      return NextResponse.json(
        { error: "Select at least 2 phones to compare." },
        { status: 400 }
      );
    }
    if (!question) {
      return NextResponse.json(
        { error: "Please enter a buyer question." },
        { status: 400 }
      );
    }

    const devices = await getDevicesBySlugs(slugs);
    const result = await generateTradeOffAdvice(devices, question);
    return NextResponse.json({ ok: true, result });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Advisor request failed." },
      { status: 500 }
    );
  }
}
