"use client";

import { useState, useEffect } from "react";
import { signIn, getProviders } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import PasswordInput from "@/components/ui/TextInputs";
import EmailInput from "@/components/ui/TextInputs";
import BigButton from "@/components/ui/Button";
import { FcGoogle } from "react-icons/fc";

// Email validation regex
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LoginForm = ({ emailLoading, setEmailLoading }) => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  // const [emailLoading, setEmailLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  useEffect(() => {
    getProviders().then(p => setGoogleEnabled(Boolean(p?.google))).catch(() => {});
  }, []);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Check for error in URL query parameters and remove them
  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      switch (errorParam) {
        case "CredentialsSignin":
          setError("Invalid email or password");
          break;
        case "Configuration":
          setError("Server configuration error. Please try again later.");
          break;
        case "AccessDenied":
          setError("Access denied. Please contact support.");
          break;
        case "Verification":
          setError("Verification failed. Please try again.");
          break;
        case "OAuthSignin":
          setError("OAuth sign in failed. Please try again.");
          break;
        case "OAuthCallback":
          setError("OAuth callback failed. Please try again.");
          break;
        case "OAuthCreateAccount":
          setError("Account creation failed. Please try again.");
          break;
        default:
          setError(
            "An error occurred during authentication. Please try again."
          );
      }

      // Remove error parameter from URL
      router.replace("/auth", { scroll: false });
    }
  }, [searchParams, router]);

  // Reset loading whenever component mounts (important for browser Back navigation)
  useEffect(() => {
    setEmailLoading(false);
    setGoogleLoading(false);
  }, [setEmailLoading]);

  // Validate fields before submit
  const validate = () => {
    const errors = {};

    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address";
    }

    if (!formData.password) {
      errors.password = "Password is required";
    } else if (formData.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    return errors;
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }

    if (error) {
      setError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setEmailLoading(true);

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setEmailLoading(false);
      return;
    }

    const { email, password } = formData;

    console.log("Starting credentials sign in...");

    try {
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (result?.error) {
        // Handle errors from signIn call
        if (result.error === "CredentialsSignin") {
          setError("Invalid email or password");
        } else if (result.error === "Configuration") {
          setError("Server configuration error. Please try again later.");
        } else {
          setError("An error occurred during sign in. Please try again.");
        }
        setEmailLoading(false);
      } else if (result?.ok) {
        // Success - redirect to dashboard
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("Sign in error:", error);
      setError("Our server is experiencing issues. Please try again later.");
      setEmailLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setGoogleLoading(true);

    console.log("Starting Google sign in...");

    try {
      const result = await signIn("google", {
        callbackUrl: "/dashboard",
        redirect: false,
      });

      if (result?.error) {
        // Handle Google sign-in errors
        if (result.error === "Configuration") {
          setError("Server configuration error. Please try again later.");
        } else if (result.error === "AccessDenied") {
          setError("Google sign in was cancelled or denied.");
        } else {
          setError("Google sign in failed. Please try again.");
        }
        setGoogleLoading(false);
      } else if (result?.ok) {
        // Success - redirect to dashboard
        router.push(result.url ?? "/dashboard");
      } else {
        // signIn returned no result (e.g. popup closed)
        setGoogleLoading(false);
        return;
      }
    } catch (error) {
      console.error("Google sign in error:", error);
      setError("Google sign in failed. Please try again.");
      setGoogleLoading(false);
    } finally {
      // Ensure loading state resets if the user closes the popup or navigates back
      setGoogleLoading(false);
    }
  };

  return (
    <>
      <div className="py-[27px] px-[24px] bg-white rounded-lg border border-[#E2E8F0]">
        {!emailLoading ? (
          <div>
            <form onSubmit={handleSubmit}>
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

              <PasswordInput
                label="Password"
                placeholder="••••"
                type="password"
                name="password"
                value={formData.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                error={fieldErrors.password}
                required
                className="mb-2"
              />

              <div className="flex items-center justify-start underline">
                <Link
                  href="/auth/forgot-password"
                  className="text-xs md:text-sm text-[#64748B] hover:text-[#020617]"
                >
                  Forgot password?
                </Link>
              </div>

              {error && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {/* Email Sign In Button */}
              <BigButton
                type="submit"
                disabled={emailLoading || googleLoading}
                loading={emailLoading}
                loadingText="Signing in..."
                className="mt-4 bg-[#5925DC] "
              >
                Sign in via email
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 17 17"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M3.83301 8.49967H13.1663M13.1663 8.49967L8.49967 3.83301M13.1663 8.49967L8.49967 13.1663"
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

            {/* Google Sign In Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || emailLoading}
              className="w-full h-[47px] shadow-[0px_4px_12px_0px_#0000001A] flex justify-center items-center gap-2 py-2 px-4 border border-[#EAECF0] rounded-md text-sm font-medium text-[#000000]  hover:bg-gray-50 cursor-pointer disabled:opacity-50 bg-white "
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
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    ></path>
                  </svg>
                  Signing in with Google...
                </div>
              ) : (
                <>
                  <FcGoogle className="w-5 h-5 text-white" />
                  Sign in with Google
                </>
              )}
            </button></>}
          </div>
        ) : (
          <div className="flex flex-col w-full h-full items-center justify-center py-[120px] bg-white relative">
            <div
              className="relative flex items-center justify-center"
              style={{ width: 80, height: 80 }}
            >
              {/* Spinner SVG */}
              <svg
                className="animate-spin-slow"
                width="80"
                height="80"
                viewBox="0 0 80 80"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                style={{ position: "absolute", top: 0, left: 0 }}
              >
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  stroke="#E5E7EB"
                  strokeWidth="8"
                  fill="none"
                />
                <path
                  d="M72 40a32 32 0 1 0-16 27.713"
                  stroke="url(#spinner-gradient)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                />
                <defs>
                  <linearGradient
                    id="spinner-gradient"
                    x1="40"
                    y1="8"
                    x2="72"
                    y2="72"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#3B82F6" />
                    <stop offset="1" stopColor="#EC4899" />
                  </linearGradient>
                </defs>
              </svg>
              {/* Centered Logo */}
              <img
                src="/skiddlysmall.png"
                alt="logo"
                className="z-10"
                style={{
                  width: "18px",
                  height: "26px",
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                }}
              />
            </div>
            <div className="mt-6 text-[#020617] text-xl font-semibold text-center">
              Logging you in
            </div>
            <style jsx global>{`
              @keyframes spin-slow {
                100% {
                  transform: rotate(360deg);
                }
              }
              .animate-spin-slow {
                animation: spin-slow 1.2s linear infinite;
              }
            `}</style>
          </div>
        )}
      </div>
    </>
  );
};

export default LoginForm;
