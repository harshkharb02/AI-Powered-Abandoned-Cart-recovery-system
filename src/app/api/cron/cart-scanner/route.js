import { NextResponse } from "next/server";
import { requireCronAuth } from "@/lib/cronAuth";
import cartScannerQueue from "@/lib/queue/CartScannerQueue";
import { logApiError, logApiSuccess, logBusinessEvent } from "@/lib/apiLogger";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const denied = requireCronAuth(request);
  if (denied) return denied;
  if (process.env.ENABLE_BACKGROUND_JOBS !== "true") {
    return NextResponse.json({ error: "Background jobs are disabled" }, { status: 503 });
  }
  try {
    logBusinessEvent("cart_scanner_cron_triggered", null, {
      timestamp: new Date().toISOString(),
    });

    // Trigger the cart scanner manually
    const result = await cartScannerQueue.triggerManualScan();

    logApiSuccess("GET", "/api/cron/cart-scanner", 200, null, {
      result: result,
    });

    return NextResponse.json({
      success: true,
      message: "Cart scanner triggered successfully",
      result: result,
    });
  } catch (error) {
    logApiError("GET", "/api/cron/cart-scanner", 500, error, null, {
      errorMessage: error.message,
    });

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
