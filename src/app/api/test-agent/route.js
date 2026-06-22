import { NextResponse } from "next/server";
import Agent from "@/models/Agent";
import db from "@/lib/mongodb";
import { VapiClient } from "@vapi-ai/server-sdk";

export async function POST(request) {
  try {
    await db();
    const body = await request.json();
    const { phoneNumber, agentId, customerName } = body || {};
    console.log(phoneNumber, agentId, customerName);

    if (!phoneNumber) {
      return NextResponse.json(
        { success: false, message: "Missing phoneNumber" },
        { status: 400 }
      );
    }

    if (!customerName) {
      return NextResponse.json(
        { success: false, message: "Missing customer name" },
        { status: 400 }
      );
    }

    if (!agentId) {
      return NextResponse.json(
        { success: false, message: "Missing assistant/agent id" },
        { status: 400 }
      );
    }

    // Optionally fetch agent details if needed for VAPI payload
    let agentDoc = null;
    if (agentId) {
      try {
        agentDoc = await Agent.findById(agentId).lean();
      } catch (_) {}
    }

    // Build Vapi client
    const token = process.env.VAPI_API_KEY || process.env.NEOBOUND_API || "";
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Missing Skiddly token " },
        { status: 500 }
      );
    }
    const client = new VapiClient({ token });

    // Resolve IDs: prefer from DB, then request, then envs
    const assistantId = process.env.VAPI_ASSISTANT_ID || "1487f640-3677-481e-8d84-250fdd4e9f8f";
    const phoneNumberId = process.env.PHONE_NUMBER_ID ||"ea3b2932-07cf-44dc-a299-769836ff5fb9"

    if (!assistantId || !phoneNumberId) {
      return NextResponse.json(
        { success: false, message: "Missing assistantId or phoneNumberId" },
        { status: 400 }
      );
    }

    // Initiate the call via VAPI
    try {
      const vapiRes = await client.calls.create({
        assistantId,
        phoneNumberId,
        customer: { number: phoneNumber },
        assistantOverrides: {
          variableValues: {
            name: customerName,
            CustomerFirstName: customerName?.split(" ")[0] || customerName,
            AgentName: (agentDoc?.agentPersona?.agentName || "").replace(
              /\s*\(.*\)\s*$/,
              ""
            ),
            StoreName: agentDoc?.storeProfile?.storeName || "",
            DiscountCode:
              agentDoc?.offerEngine?.availableDiscounts?.selectedCodes?.[0]
                ?.code || "",
            Last4Digits: phoneNumber?.replace(/\D/g, "").slice(-4) || "",
            TimeAbandoned: "",
            ProductNames: Array.isArray(
              agentDoc?.callLogic?.lastAbandonedCart?.products
            )
              ? agentDoc.callLogic.lastAbandonedCart.products
                  .map((p) => p?.title)
                  .filter(Boolean)
                  .join(", ")
              : "",
            CartValue:
              agentDoc?.callLogic?.lastAbandonedCart?.value != null
                ? String(agentDoc.callLogic.lastAbandonedCart.value)
                : "",
          },
        },
      });

      return NextResponse.json({ success: true, data: vapiRes });
    } catch (err) {
      console.error("VAPI call failed", err);
      return NextResponse.json(
        { success: false, message: "Failed to initiate VAPI call" },
        { status: 500 }
      );
    }
  } catch (err) {
    console.error("/api/test-agent error", err);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
