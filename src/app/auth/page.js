"use client";

import { useState, Suspense } from "react";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

const AuthPage = () => {
  const [activeTab, setActiveTab] = useState("signin");
  const [emailLoading, setEmailLoading] = useState(false);

  return (
    <div className="min-h-screen sm:p-4 p-2  flex bg-gradient-to-b from-purple-200 via-purple-50 to-purple-100">
      <div className=" md:w-[35%] relative hidden md:flex flex-col items-center justify-center">
        <div className="flex flex-col items-center w-full">
          <div className="mb-4 w-full flex items-center">
            {/* Logo */}
            <img
              src="/skiddly.svg"
              alt="Skiddly Logo"
              className="w-[45%] h-[5vw] object-contain mx-auto"
              style={{ filter: "drop-shadow(0 2px 8px rgba(128,90,213,0.15))" }}
            />
          </div>
        </div>
      </div>

      <div
        style={{
          backgroundImage: "url('/dotpattern.svg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        className="w-full md:w-[65%] flex border border-[#D9D6FE] p-4 md:p-0 bg-[#F9FAFB] rounded-lg flex-col "
      >
        <div className="w-full flex md:hidden justify-start">
          <img
            src="/skiddly.svg"
            alt="Skiddly Logo"
            className="w-24 h-10 object-contain ml-4"
            style={{ filter: "drop-shadow(0 2px 8px rgba(128,90,213,0.15))" }}
          />
        </div>
        <div className="flex-1 flex  justify-center items-center">
          <div className="md:max-w-[420px] md:min-w-[220px] md:w-[420px] w-full">
            {!emailLoading && (
              <div className="flex mb-6 p-1  bg-[#F2F4F7] rounded-full overflow-hidden relative">
                <div className="w-full h-full relative flex">
                  <button
                    className={`flex-1 py-2 cursor-pointer   md:text-sm text-xs font-semibold transition-all duration-200 relative z-10 ${
                      activeTab === "signin"
                        ? "text-[#020617]"
                        : "text-[#667085]"
                    }`}
                    onClick={() => setActiveTab("signin")}
                  >
                    Sign In
                  </button>
                  <button
                    className={`flex-1 py-2 md:text-sm text-xs cursor-pointer font-semibold transition-all duration-200 relative z-10 ${
                      activeTab === "signup" ? "text-[#020617]" : "text-[#667085]"
                    }`}
                    onClick={() => setActiveTab("signup")}
                  >
                    Sign up
                  </button>
                  {/* Animated slider */}
                  <div
                    className={`absolute top-0 h-full bg-white rounded-full shadow-sm transition-all duration-200 ease-in-out ${
                      activeTab === "signin" ? "left-0 w-1/2" : "left-1/2 w-1/2"
                    }`}
                  />
                </div>
              </div>
            )}
            {/* Form */}
            <div>
              {activeTab === "signin" ? (
                <Suspense fallback={null}>
                  <LoginForm
                    emailLoading={emailLoading}
                    setEmailLoading={setEmailLoading}
                  />
                </Suspense>
              ) : (
                <RegisterForm />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
