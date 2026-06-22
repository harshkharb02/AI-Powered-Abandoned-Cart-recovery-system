import nodemailer from "nodemailer";

// It's generally fine, but here are some improvements for production use:
// - Don't log sensitive info
// - Consider using environment variables for all config, not just Gmail
// - Handle transporter errors on creation
// - Use async/await properly

// Create transporter (Gmail example, but could be any SMTP)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "pubgid9021@gmail.com",
    pass: process.env.EMAIL_PASS || "sanjeev9021",
  },
});

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.error("Email transporter verification failed:", error.message);
    console.log("Please check your email configuration:");
    console.log(
      "1. Make sure EMAIL_USER and EMAIL_PASS environment variables are set"
    );
    console.log(
      "2. For Gmail, use an App Password instead of your regular password"
    );
    console.log(
      "3. Enable 2-factor authentication and generate an App Password"
    );
  } else {
    console.log("✅ Email transporter is ready");
  }
});

export const sendEmail = async ({ to, subject, text, html }) => {
  console.log("📧 Attempting to send email...");
  console.log("To:", to);
  console.log("Subject:", subject);
  console.log("Email user:", process.env.EMAIL_USER || "pubgid9021@gmail.com");
  console.log("Email pass set:", process.env.EMAIL_PASS ? "YES" : "NO");

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_USER || "pubgid9021@gmail.com",
      to,
      subject,
      text,
      html,
    });

    console.log("✅ Email sent successfully!");
    console.log("Message ID:", info.messageId);
    console.log("Response:", info.response);

    return info;
  } catch (error) {
    console.error("❌ Email sending failed!");
    console.error("Error message:", error.message);
    console.error("Error code:", error.code);
    console.error("Full error:", error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

export const generateOTP = () => {
  // Generates a 6-digit numeric OTP as a string
  return Math.floor(100000 + Math.random() * 900000).toString();
};
