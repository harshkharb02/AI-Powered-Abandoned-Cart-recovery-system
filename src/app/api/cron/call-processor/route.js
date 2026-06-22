import { NextResponse } from "next/server";
import callQueueProcessor from "@/lib/queue/CallQueueProcessor";

export async function GET(request) {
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
