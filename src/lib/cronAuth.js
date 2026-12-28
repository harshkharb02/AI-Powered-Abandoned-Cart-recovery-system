import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

// Fail closed. Vercel Cron can send this same Authorization header.
export function requireCronAuth(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Background jobs are not configured" }, { status: 503 });
  }
  const expected = Buffer.from("Bearer " + secret);
  const supplied = Buffer.from(request.headers.get("authorization") || "");
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
