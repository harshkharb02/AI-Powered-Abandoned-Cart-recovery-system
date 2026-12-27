import { NextResponse } from "next/server";
import { requireCronAuth } from "@/lib/cronAuth";
import { initializeAllQueues } from "@/lib/queue";

let isInitialized = false;

export const dynamic = "force-dynamic";

export async function GET(request) {
  const denied = requireCronAuth(request);
  if (denied) return denied;
  if (process.env.ENABLE_BACKGROUND_JOBS !== "true") {
    return NextResponse.json({ error: "Background jobs are disabled" }, { status: 503 });
  }
  if (process.env.VERCEL === "1") {
    return NextResponse.json({ error: "Use authenticated cron endpoints on Vercel" }, { status: 409 });
  }
  if (isInitialized) {
    return NextResponse.json({
      message: "Queues already initialized",
      initialized: true,
    });
  }

  try {
    console.log("🚀 Initializing queues via API...");
    await initializeAllQueues();
    isInitialized = true;

    return NextResponse.json({
      success: true,
      message: "Queues initialized successfully",
      initialized: true,
    });
  } catch (error) {
    console.error("❌ Failed to initialize queues:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
