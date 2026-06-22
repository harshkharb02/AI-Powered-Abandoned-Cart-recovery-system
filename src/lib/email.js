import nodemailer from "nodemailer";

function getEmailConfig() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!user || !pass) {
    throw new Error(
      "EMAIL_USER and EMAIL_PASS environment variables must be set"
    );
  }

  return { user, pass };
}

let transporter;

function getTransporter() {
  if (!transporter) {
    const { user, pass } = getEmailConfig();

    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });

    transporter.verify((error) => {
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
  }

  return transporter;
}

export const sendEmail = async ({ to, subject, text, html }) => {
  const { user } = getEmailConfig();

  console.log("📧 Attempting to send email...");
  console.log("To:", to);
  console.log("Subject:", subject);

  try {
    const info = await getTransporter().sendMail({
      from: user,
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
  return Math.floor(100000 + Math.random() * 900000).toString();
};
