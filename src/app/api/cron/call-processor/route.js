import { NextResponse } from "next/server";
import { requireCronAuth } from "@/lib/cronAuth";
import callQueueProcessor from "@/lib/queue/CallQueueProcessor";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const denied = requireCronAuth(request);
  if (denied) return denied;
  if (process.env.ENABLE_BACKGROUND_JOBS !== "true") {
    return NextResponse.json({ error: "Background jobs are disabled" }, { status: 503 });
  }
  if (!process.env.VAPI_API_KEY) {
    return NextResponse.json({ error: "VAPI is not configured" }, { status: 503 });
  }
  try {
    console.log("📞 API: Call processor cron job triggered");

    // Trigger the call processor manually
    await callQueueProcessor.triggerProcessing();

    return NextResponse.json({
      success: true,
      message: "Call processor triggered successfully",
    });
  } catch (error) {
    console.error("❌ Call processor API error:", error.message);

    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Also support POST for flexibility
  return GET(request);
}
