"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import EmailInput from "@/components/ui/TextInputs";
import PasswordInput from "@/components/ui/TextInputs";
import TextInput from "@/components/ui/TextInputs";
import BigButton from "@/components/ui/Button";
import Link from "next/link";
import { useAuth } from "@/lib/hooks";

const ForgotPasswordForm = () => {
  const router = useRouter();
  const { forgotPassword, verifyOTP, resendOTP, resetPassword } = useAuth();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    email: "",
    otp: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [successMessage, setSuccessMessage] = useState("");
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  // Email validation regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Validate email
  const validateEmail = () => {
    const errors = {};

    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address";
    }

    return errors;
  };

  // Validate OTP
  const validateOTP = () => {
    const errors = {};

    if (!formData.otp.trim()) {
      errors.otp = "OTP is required";
    } else if (!/^\d{6}$/.test(formData.otp.trim())) {
      errors.otp = "OTP must be 6 digits";
    }

    return errors;
  };

  // Validate passwords
  const validatePasswords = () => {
    const errors = {};

    if (!formData.newPassword) {
      errors.newPassword = "Password is required";
    } else if (formData.newPassword.length < 6) {
      errors.newPassword = "Password must be at least 6 characters";
    } else if (formData.newPassword.length > 128) {
      errors.newPassword = "Password must be less than 128 characters";
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (formData.newPassword !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    return errors;
  };

  useEffect(() => {
    let timer;
    if (resendCountdown > 0) {
      timer = setTimeout(() => setResendCountdown(resendCountdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  useEffect(() => {
    let timer;
    if (redirectCountdown > 0) {
      timer = setTimeout(
        () => setRedirectCountdown(redirectCountdown - 1),
        1000
      );
    }
    return () => clearTimeout(timer);
  }, [redirectCountdown]);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    // Validate email before submitting
    const errors = validateEmail();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      await forgotPassword.mutateAsync({
        email: formData.email.trim().toLowerCase(),
      });
      setStep(2);
      setResendCountdown(60); // Start 60 second countdown
    } catch (error) {
      setError(error.message || "Something went wrong. Please try again.");
    }
  };

  const handleResendOTP = async () => {
    setError("");
    setFieldErrors({});
    setSuccessMessage("");

    try {
      await resendOTP.mutateAsync({
        email: formData.email.trim().toLowerCase(),
      });
      setResendCountdown(60); // Reset countdown
      // Show success message briefly
      setSuccessMessage("OTP resent successfully!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (error) {
      setError(error.message || "Failed to resend OTP. Please try again.");
    }
  };

  const handleOTPSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    // Validate OTP before submitting
    const errors = validateOTP();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      await verifyOTP.mutateAsync({
        email: formData.email.trim().toLowerCase(),
        otp: formData.otp.trim(),
      });
      setStep(3);
    } catch (error) {
      setError(error.message || "Invalid OTP. Please try again.");
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    // Validate passwords before submitting
    const errors = validatePasswords();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      await resetPassword.mutateAsync({
        email: formData.email.trim().toLowerCase(),
        otp: formData.otp.trim(),
        newPassword: formData.newPassword,
      });

      setSuccess(true);
      setRedirectCountdown(3);
      setTimeout(() => {
        router.push("/auth");
      }, 3000);
    } catch (error) {
      setError(error.message || "Failed to reset password. Please try again.");
    }
  };

  const handleInputChange = (field, value) => {
    let processedValue = value;

    // Format OTP input - only allow digits and limit to 6 characters
    if (field === "otp") {
      processedValue = value.replace(/\D/g, "").slice(0, 6);
    }

    setFormData((prev) => ({
      ...prev,
      [field]: processedValue,
    }));

    // Clear field-specific error when user starts typing
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }

    // Clear general error and success message when user makes changes
    if (error) {
      setError("");
    }
    if (successMessage) {
      setSuccessMessage("");
    }
  };

  const goBack = () => {
    if (step > 1) {
      setStep(step - 1);
      setError("");
      setFieldErrors({});
    }
  };

  const editEmail = () => {
    setStep(1);
    setError("");
    setFieldErrors({});
    setResendCountdown(0);
  };

  if (success) {
    return (
      <div className="py-[27px] px-[24px] bg-white rounded-lg border border-[#E2E8F0]">
        <div className="text-center">
          {/* Success Icon */}
          <div className="mx-auto flex items-center justify-center mb-6">
            <div>
              <img
                src="/Success.png"
                alt="Success"
                className="w-[200px] h-[200px]"
              />
            </div>
          </div>

          <h2 className="text-2xl font-semibold text-[#020617] mb-2">
            Password saved!
          </h2>
          <p className="text-sm text-[#98A2B3]">
            Back to login in 0:0{redirectCountdown}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {step === 1 ? (
        // Step 1: Email input
        <>
          <h2 className="text-2xl font-semibold text-[#020617] mb-6">
            Reset Password
          </h2>
          <div className="py-[27px] px-[24px] bg-white rounded-lg border border-[#E2E8F0]">
            <form onSubmit={handleEmailSubmit} className="">
              <EmailInput
                label="Email"
                placeholder="Eg. john@abc.com"
                type="email"
                name="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                error={fieldErrors.email}
                required
                className="mb-4"
              />

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <BigButton
                type="submit"
                loading={forgotPassword.isPending}
                loadingText="Sending OTP..."
                showIcon={true}
                className="mt-4"
              >
                Next
              </BigButton>
            </form>
            <div className="mt-4 text-left">
              <Link
                href="/auth"
                className="text-sm text-[#020617] hover:text-[#020617] underline"
              >
                Back to login
              </Link>
            </div>
          </div>
        </>
      ) : step === 2 ? (
        // Step 2: OTP input
        <>
          <h2 className="text-2xl font-semibold text-[#020617] ">Enter OTP</h2>

          <div className="mb-6">
            <p className="text-sm font-medium text-[#020617]">
              Sent on {formData.email}
              <button
                type="button"
                onClick={editEmail}
                className="ml-2 text-[#6938EF] cursor-pointer "
              >
                <span className="text-sm font-medium text-[#98A2B3]">|</span>{" "}
                <span className="ml-2 font-semibold">Edit</span>
              </button>
            </p>
          </div>
          <div className="py-[27px] px-[24px] bg-white rounded-lg border border-[#E2E8F0]">
            <form onSubmit={handleOTPSubmit} className="">
              <TextInput
                label="One time password"
                placeholder="Enter 6-digit code"
                type="text"
                name="otp"
                value={formData.otp}
                onChange={(e) => handleInputChange("otp", e.target.value)}
                error={fieldErrors.otp}
                required
                className="mb-4  "
                maxLength={6}
              />

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {successMessage && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
                  <p className="text-sm text-green-600">{successMessage}</p>
                </div>
              )}

              <BigButton
                type="submit"
                loading={verifyOTP.isPending}
                loadingText="Verifying..."
                showIcon={true}
                className="mt-4"
              >
                Next
              </BigButton>
            </form>

            {/* Resend OTP Section */}
            <div className="mt-6 flex gap-2 text-center items-center ">
              <p className="text-sm font-medium text-[#020617] ">
                Didn't receive the code?
              </p>
              {resendCountdown > 0 ? (
                <p className="text-sm text-[#6938EF] font-semibold">
                  Resend in {resendCountdown}s
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={resendOTP.isPending}
                  className="text-sm text-[#6938EF] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resendOTP.isPending ? "Sending..." : "Resend OTP"}
                </button>
              )}
            </div>
            <div className="mt-4 text-left">
              <Link
                href="/auth"
                className="text-sm text-[#020617] hover:text-[#020617] underline"
              >
                Back to login
              </Link>
            </div>
          </div>
        </>
      ) : (
        // Step 3: New password
        <>
          <h2 className="text-2xl font-bold text-[#020617] mb-6">
            Set a new password
          </h2>
          <div className="py-[27px] px-[24px] bg-white rounded-lg border border-[#E2E8F0]">
            <form onSubmit={handlePasswordReset} className="">
              <PasswordInput
                label="New Password"
                placeholder="••••••"
                type="password"
                name="newPassword"
                value={formData.newPassword}
                onChange={(e) =>
                  handleInputChange("newPassword", e.target.value)
                }
                error={fieldErrors.newPassword}
                required
                className="mb-4"
              />

              <PasswordInput
                label="New Password again"
                placeholder="••••••"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={(e) =>
                  handleInputChange("confirmPassword", e.target.value)
                }
                error={fieldErrors.confirmPassword}
                required
                className="mb-4"
              />

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <BigButton
                type="submit"
                loading={resetPassword.isPending}
                loadingText="Resetting password..."
                showIcon={true}
                className="mt-4"
              >
                Reset password
              </BigButton>
            </form>
            <div className="mt-4 text-left">
              <Link
                href="/auth"
                className="text-sm text-[#020617] hover:text-[#020617] underline"
              >
                Back to login
              </Link>
            </div>
          </div>
        </>
      )}

      {/* Back link */}
    </>
  );
};

export default ForgotPasswordForm;
