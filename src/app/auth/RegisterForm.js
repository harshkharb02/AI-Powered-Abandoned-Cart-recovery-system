"use client";

import { useState, useEffect } from "react";
import { signIn, getProviders } from "next-auth/react";
import TextInput from "@/components/ui/TextInputs";
import PasswordInput from "@/components/ui/TextInputs";
import EmailInput from "@/components/ui/TextInputs";
import BigButton from "@/components/ui/Button";
import { FcGoogle } from "react-icons/fc";

// Validation regex patterns
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nameRegex = /^[a-zA-Z\s'-]+$/;

const RegisterForm = () => {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false); // email/password loading
  const [googleEnabled, setGoogleEnabled] = useState(false);
  useEffect(() => {
    getProviders().then(p => setGoogleEnabled(Boolean(p?.google))).catch(() => {});
  }, []);
  const [googleLoading, setGoogleLoading] = useState(false); // google sign-in loading
  const [step, setStep] = useState(1);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formData, setFormData] = useState({
    email: "",
    name: "",
    password: "",
    confirmPassword: "",
  });

  // Validation functions
  const validateEmail = (email) => {
    if (!email.trim()) return "Email is required";
    if (!emailRegex.test(email.trim()))
      return "Please enter a valid email address";
    return null;
  };

  const validateName = (name) => {
    if (!name.trim()) return "Name is required";
    if (name.trim().length < 2)
      return "Name must be at least 2 characters long";
    if (name.trim().length > 50) return "Name must be less than 50 characters";
    if (!nameRegex.test(name.trim())) {
      return "Name can only contain letters, spaces, hyphens, and apostrophes";
    }
    return null;
  };

  const validatePassword = (password) => {
    if (!password) return "Password is required";
    if (password.length < 6)
      return "Password must be at least 6 characters long";
    if (password.length > 128)
      return "Password must be less than 128 characters";
    return null;
  };

  const validateConfirmPassword = (password, confirmPassword) => {
    if (!confirmPassword) return "Please confirm your password";
    if (password !== confirmPassword) return "Passwords do not match";
    return null;
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setLoading(true);

    const emailError = validateEmail(formData.email);
    if (emailError) {
      setFieldErrors({ email: emailError });
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok)
        throw new Error(response.status >= 500 ? "Registration is temporarily unavailable. Try the demo or come back later." : data.message || "Failed to check email");

      if (data.exists) {
        setError("Email already registered. Please sign in instead.");
      } else {
        setStep(2);
      }
    } catch (error) {
      console.error("Email check error:", error);
      setError(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setLoading(true);

    const { email, name, password, confirmPassword } = formData;
    const errors = {};

    const emailError = validateEmail(email);
    if (emailError) errors.email = emailError;

    const nameError = validateName(name);
    if (nameError) errors.name = nameError;

    const passwordError = validatePassword(password);
    if (passwordError) errors.password = passwordError;

    const confirmPasswordError = validateConfirmPassword(
      password,
      confirmPassword
    );
    if (confirmPasswordError) errors.confirmPassword = confirmPasswordError;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Registration failed");

      console.log("Registration successful, signing in...");

      signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        callbackUrl: "/dashboard",
      });
    } catch (error) {
      console.error("Registration error:", error);
      setError(error.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setError("");
    setGoogleLoading(true);

    console.log("Starting Google sign in...");

    signIn("google", { callbackUrl: "/dashboard" });
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field])
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    if (error) setError("");
  };

  const goBack = () => {
    setStep(1);
    setError("");
    setFieldErrors({});
  };

  return (
    <div className="py-[27px] px-[24px] bg-white rounded-lg border border-[#E2E8F0]">
      {step === 1 ? (
        <>
          <h2 className="text-xl md:text-2xl font-semibold text-[#020617] text-center mb-4">
            Start for free
          </h2>

          <form onSubmit={handleEmailSubmit}>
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
              loading={loading}
              loadingText="Checking email..."
              className="mt-4"
            >
              Sign up via email
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M3.33398 7.99967H12.6673M12.6673 7.99967L8.00065 3.33301M12.6673 7.99967L8.00065 12.6663"
                  stroke="#F8FAFC"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </BigButton>
          </form>
            <a href="/demo" className="block text-center text-violet-700 font-semibold mt-5">Try demo without an account →</a>
            {googleEnabled && <>

          <div className="text-[#020617] py-4 text-center text-xs md:text-sm font-medium">
            or
          </div>

          <button
            type="button"
            onClick={() => {
              if (!googleLoading) handleGoogleSignIn();
            }}
            className="w-full h-[47px] shadow-[0px_4px_12px_0px_#0000001A] flex justify-center items-center gap-2 py-2 px-4 border border-[#EAECF0] rounded-md text-sm font-medium text-[#000000] bg-white hover:bg-gray-50 cursor-pointer"
          >
            {googleLoading ? (
              <div className="flex items-center gap-2">
                <svg
                  className="animate-spin h-5 w-5 text-gray-600"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
                Signing up with Google...
              </div>
            ) : (
              <>
                <FcGoogle className="w-5 h-5" />
                Sign up with Google
              </>
            )}
          </button></>}
        </>
      ) : (
        <>
          <h2 className="text-xl md:text-2xl font-semibold text-center text-[#020617] mb-4">
            One last step
          </h2>

          <form onSubmit={handleFinalSubmit}>
            <TextInput
              label="Name"
              placeholder="Enter your full name"
              type="text"
              name="name"
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              error={fieldErrors.name}
              required
              className="mb-4"
            />

            <PasswordInput
              label="Password"
              placeholder="••••"
              type="password"
              name="password"
              value={formData.password}
              onChange={(e) => handleInputChange("password", e.target.value)}
              error={fieldErrors.password}
              required
              className="mb-4"
            />

            <PasswordInput
              label="Set Password"
              placeholder="••••"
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

            <div className="flex gap-3">
              <BigButton
                type="submit"
                loading={loading}
                loadingText="Creating account..."
                className="flex-1"
              >
                Create account
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M3.33398 7.99967H12.6673M12.6673 7.99967L8.00065 3.33301M12.6673 7.99967L8.00065 12.6663"
                    stroke="#F8FAFC"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </BigButton>
            </div>
          </form>
        </>
      )}
    </div>
  );
};

export default RegisterForm;
