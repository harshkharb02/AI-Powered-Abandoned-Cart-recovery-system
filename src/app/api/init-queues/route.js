import { NextResponse } from "next/server";
import { initializeAllQueues } from "@/lib/queue";

let isInitialized = false;

export async function GET() {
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
