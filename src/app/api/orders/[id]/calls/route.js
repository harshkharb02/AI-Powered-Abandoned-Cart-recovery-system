import { NextResponse } from "next/server";
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import Call from "@/models/Call";
import {
  logApiError,
  logApiSuccess,
  logAuthFailure,
  logDbOperation,
} from "@/lib/apiLogger";

export async function GET(request, { params }) {
  let session;

  try {
    // Await params before using them
    const { id } = await params;

    // Get user session
    session = await auth();

    if (!session?.user?.email) {
      logAuthFailure(
        "GET",
        `/api/orders/${id}/calls`,
        null,
        "No session or user email"
      );
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();

    // Find calls for the specific abandoned cart
    const calls = await Call.find({
      abandonedCartId: id,
    })
      .populate("agentId", "name")
      .sort({ createdAt: -1 }) // Latest call first
      .lean();

    // Transform call data to match frontend expectations
    const transformedCalls = calls.map((call) => ({
      id: call._id,
      callId: call.callId,
      customerNumber: call.customerNumber,
      callStatus: call.callStatus,
      callOutcome: call.callOutcome,
      finalAction: call.finalAction,
      providerEndReason: call.providerEndReason,
      endedReason: call.endedReason,
      cost: call.cost,
      duration: call.duration,
      picked: call.picked,
      transcript: call.transcript,
      summary: call.summary,
      recordingUrl: call.recordingUrl,
      callAnalysis: call.callAnalysis,
      correlationId: call.correlationId,
      nextCallTime: call.nextCallTime,
      createdAt: call.createdAt,
      updatedAt: call.updatedAt,
      agentName: call.agentId?.name || "Unknown Agent",
    }));

    logDbOperation("read", "Call", session.user, {
      operation: "fetch_calls",
      abandonedCartId: id,
      count: transformedCalls.length,
    });

    logApiSuccess("GET", `/api/orders/${id}/calls`, 200, session.user, {
      callCount: transformedCalls.length,
      abandonedCartId: id,
    });

    return NextResponse.json({
      success: true,
      calls: transformedCalls,
    });
  } catch (error) {
    console.error("Error fetching call details:", error);

    logApiError("GET", `/api/orders/${id}/calls`, 500, error, session?.user, {
      abandonedCartId: id,
    });

    return NextResponse.json(
      { success: false, error: "Failed to fetch call details" },
      { status: 500 }
    );
  }
}
