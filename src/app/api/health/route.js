import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";

export async function GET() {
  try {
    // Check database connection
    await connectDB();

    // Basic health check response
    const healthData = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      version: process.env.npm_package_version || "1.0.0",
      services: {
        database: "connected",
        api: "running",
      },
    };

    return NextResponse.json(healthData, { status: 200 });
  } catch (error) {
    // Return unhealthy status if database connection fails
    const healthData = {
      status: "unhealthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      version: process.env.npm_package_version || "1.0.0",
      services: {
        database: "disconnected",
        api: "running",
      },
      error: error.message,
    };

    return NextResponse.json(healthData, { status: 503 });
  }
}
