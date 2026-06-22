import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { generateOTP, sendEmail } from "@/lib/email";
import {
  logApiError,
  logApiSuccess,
  logAuthEvent,
  logDbOperation,
  logBusinessEvent,
} from "@/lib/apiLogger";

export async function POST(req) {
  try {
    const { email } = await req.json();

    logBusinessEvent("forgot_password_requested", null, {
      email,
    });

    if (!email) {
      logApiError(
        "POST",
        "/api/auth/forgot-password",
        400,
        new Error("Email is required"),
        null
      );
      return NextResponse.json(
        { message: "Email is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findOne({ email });

    logBusinessEvent("forgot_password_user_lookup", null, {
      email,
      userFound: !!user,
    });

    if (!user) {
      logAuthEvent("forgot_password_user_not_found", { email });
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    logDbOperation(
      "read",
      "User",
      { id: user._id.toString(), email },
      {
        operation: "find_by_email_for_password_reset",
      }
    );

    const otp = generateOTP();

    logBusinessEvent(
      "forgot_password_otp_generated",
      { id: user._id.toString(), email },
      {
        otpLength: otp.length,
      }
    );
    const otpExpiry = new Date();
    otpExpiry.setMinutes(otpExpiry.getMinutes() + 10);

    user.otp = {
      code: otp,
      expiresAt: otpExpiry,
    };

    await user.save();

    logDbOperation(
      "update",
      "User",
      { id: user._id.toString(), email },
      {
        operation: "update_otp_for_password_reset",
        otpExpiry: otpExpiry,
      }
    );

    logAuthEvent(
      "forgot_password_otp_generated",
      { id: user._id.toString(), email },
      {
        userId: user._id.toString(),
        otpExpiry: otpExpiry,
      }
    );

    // Send OTP email
    try {
      await sendEmail({
        to: email,
        subject: "Password Reset OTP - Skiddly",
        text: `Your OTP for password reset is: ${otp}. This code will expire in 10 minutes.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #5925DC;">Password Reset Request</h2>
            <p>You requested a password reset for your Skiddly account.</p>
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
              <h3 style="color: #5925DC; font-size: 24px; letter-spacing: 4px;">${otp}</h3>
            </div>
            <p>This code will expire in <strong>10 minutes</strong>.</p>
            <p>If you didn't request this password reset, please ignore this email.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="color: #666; font-size: 12px;">This is an automated message from Skiddly.</p>
          </div>
        `,
      });

      logApiSuccess(
        "POST",
        "/api/auth/forgot-password",
        200,
        { id: user._id.toString(), email },
        {
          email: email,
          otpSent: true,
        }
      );
    } catch (emailError) {
      logApiError(
        "POST",
        "/api/auth/forgot-password",
        500,
        emailError,
        { id: user._id.toString(), email },
        {
          email: email,
          otpSent: false,
          errorType: "email_send_failed",
        }
      );

      return NextResponse.json(
        {
          message: "OTP generated but failed to send email. Please try again.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "OTP sent successfully" },
      { status: 200 }
    );
  } catch (error) {
    logApiError("POST", "/api/auth/forgot-password", 500, error, null, {
      email: req.body?.email,
    });
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
