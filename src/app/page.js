import Image from "next/image";
import { auth } from "@/auth";
import Link from "next/link";

export default async function Home() {
  const session = await auth();
  return (
    <div className="min-h-screen" style={{ fontFamily: "Satoshi, sans-serif" }}>
      {/* Main content with gradient background */}
      <div
        className="relative min-h-screen bg-gradient-to-br from-blue-100 via-blue-200 to-blue-300 overflow-hidden"
        style={{
          background: "linear-gradient(to bottom, #DCDEFB 0%, #A1A7F7 100%)",
        }}
      >
        {/* Background animated patterns */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Large background elements */}
          <div
            className="absolute top-20 -left-8 w-16 h-16 bg-white rounded-full animate-pulse opacity-10"
            style={{ animationDelay: "0s", animationDuration: "8s" }}
          ></div>
          <div
            className="absolute top-40 -right-6 w-12 h-12 bg-white rounded-full animate-bounce opacity-15"
            style={{ animationDelay: "2s", animationDuration: "6s" }}
          ></div>
          <div
            className="absolute bottom-32 -left-4 w-10 h-10 bg-white transform rotate-45 animate-spin opacity-10"
            style={{ animationDuration: "15s" }}
          ></div>
          <div
            className="absolute bottom-20 -right-8 w-14 h-14 bg-white rounded-full animate-pulse opacity-12"
            style={{ animationDelay: "4s", animationDuration: "7s" }}
          ></div>

          {/* Medium floating elements */}
          <div
            className="absolute top-1/3 left-4 w-6 h-6 bg-white rounded-full animate-ping opacity-8"
            style={{ animationDelay: "1s", animationDuration: "5s" }}
          ></div>
          <div
            className="absolute top-2/3 right-8 w-5 h-5 bg-white transform rotate-45 animate-pulse opacity-10"
            style={{ animationDelay: "3s", animationDuration: "4s" }}
          ></div>
        </div>

        {/* Header with logo and navigation */}
        <header className="pt-4 sm:pt-8 pb-4">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between animate-on-load animate-fade-in-down">
              <div className="flex items-center">
                <Image
                  src="/logo.svg"
                  alt="Skiddly"
                  width={128}
                  height={34}
                  className="h-6 sm:h-8 w-auto"
                />
              </div>

              {/* Navigation buttons */}
              <div className="flex items-center cursor-pointer">
                {session ? (
                  <Link href="/dashboard">
                    <button
                      className="text-white cursor-pointer px-3 sm:px-6 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:opacity-90"
                      style={{
                        backgroundColor: "#121C90",
                      }}
                    >
                      <span className="hidden sm:inline">Go to Dashboard</span>
                      <span className="sm:hidden">Dashboard</span>
                    </button>
                  </Link>
                ) : (
                  <Link href="/auth">
                    <button
                      className="text-white px-3 sm:px-6 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:opacity-90"
                      style={{
                        backgroundColor: "#121C90",
                      }}
                    >
                      Get Started
                    </button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Hero section */}
        <main className="container mx-auto px-4 py-8 sm:py-16 text-center">
          <div className="max-w-4xl mx-auto relative">
            {/* Animated decorative patterns */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {/* Static dot pattern background */}
              <div
                className="absolute top-0 left-1/2 transform -translate-x-1/2 animate-on-load animate-fade-in animation-delay-1200"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, #D1D5DB 2px, transparent 2px)",
                  backgroundSize: "24px 24px",
                  backgroundPosition: "center center",
                  width: "80%",
                  height: "50%",
                }}
              ></div>

              {/* Animated floating elements */}
              <div
                className="absolute top-10 left-10 w-4 h-4 bg-blue-300 rounded-full animate-ping opacity-30"
                style={{ animationDelay: "1s", animationDuration: "4s" }}
              ></div>
              <div
                className="absolute top-20 right-16 w-3 h-3 bg-purple-300 rounded-full animate-bounce opacity-40"
                style={{ animationDelay: "2s", animationDuration: "3s" }}
              ></div>
              <div
                className="absolute top-32 left-1/4 w-5 h-5 bg-blue-400 rounded-full animate-pulse opacity-30"
                style={{ animationDelay: "0.5s", animationDuration: "5s" }}
              ></div>

              {/* Geometric shapes */}
              <div
                className="absolute top-16 right-1/4 w-6 h-6 bg-blue-300 transform rotate-45 animate-spin opacity-20"
                style={{ animationDuration: "10s" }}
              ></div>
              <div
                className="absolute top-40 left-16 w-3 h-3 bg-purple-400 transform rotate-45 animate-pulse opacity-30"
                style={{ animationDelay: "3s" }}
              ></div>

              {/* Large floating circles */}
              <div
                className="absolute top-0 right-0 w-12 h-12 bg-gradient-to-r from-blue-200 to-purple-200 rounded-full animate-pulse opacity-20"
                style={{ animationDelay: "1.5s", animationDuration: "6s" }}
              ></div>
              <div
                className="absolute bottom-10 left-8 w-8 h-8 bg-blue-300 rounded-full animate-bounce opacity-25"
                style={{ animationDelay: "4s", animationDuration: "4s" }}
              ></div>

              {/* Small scattered dots */}
              <div
                className="absolute top-24 left-3/4 w-2 h-2 bg-purple-300 rounded-full animate-ping opacity-40"
                style={{ animationDelay: "2.5s", animationDuration: "3s" }}
              ></div>
              <div
                className="absolute bottom-16 right-1/3 w-2.5 h-2.5 bg-blue-400 rounded-full animate-ping opacity-35"
                style={{ animationDelay: "3.5s", animationDuration: "3.5s" }}
              ></div>
              <div
                className="absolute top-1/3 right-10 w-2 h-2 bg-purple-400 rounded-full animate-bounce opacity-30"
                style={{ animationDelay: "5s", animationDuration: "2.5s" }}
              ></div>
            </div>

            <h1
              className="max-w-xl mx-auto text-2xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6 leading-tight relative z-10 animate-on-load animate-fade-in-up animation-delay-200 px-2"
              style={{ color: "#121C90" }}
            >
              We give Shopify merchants a voice that customers actually feel.
            </h1>

            <p
              className="text-base sm:text-xl mb-6 sm:mb-8 max-w-2xl font-medium mx-auto leading-relaxed relative z-10 animate-on-load animate-fade-in-up animation-delay-400 px-2"
              style={{ color: "#121C90" }}
            >
              Skiddly's empathetic AI calls recover lost carts by building real
              human-like connections — turning abandoned checkouts into loyal
              customers.
            </p>

            {/* Screenshot Preview */}
            <div className="mb-6 sm:mb-8 mx-auto max-w-4xl animate-on-load animate-scale-in animation-delay-600">
              <div className="relative rounded-lg sm:rounded-2xl overflow-hidden shadow-2xl border border-white/20">
                <Image
                  src="/screenshot.png"
                  alt="Skiddly AI Agent Interface Preview"
                  width={1200}
                  height={800}
                  className="w-full h-auto filter blur-sm hover:blur-none transition-all duration-300"
                  style={{
                    filter: "blur(2px)",
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none"></div>

                {/* Centered CTA Button */}
                <div className="absolute inset-0 flex flex-col items-center justify-center animate-on-load animate-fade-in animation-delay-1000 px-4">
                  <Link href="/auth">
                    <button
                      className="text-white px-6 sm:px-12 py-2.5 sm:py-4 text-sm sm:text-lg font-semibold rounded-full shadow-2xl hover:shadow-3xl transition-all duration-200 hover:opacity-90 cursor-pointer backdrop-blur-sm bg-opacity-90"
                      style={{
                        backgroundColor: "#121C90",
                        boxShadow:
                          "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.1)",
                      }}
                    >
                      Try it Now
                    </button>
                  </Link>

                  {!session && (
                    <p className="text-black text-xs sm:text-sm font-medium mt-2 sm:mt-4 animate-on-load animate-fade-in animation-delay-1200 text-center">
                      Get{" "}
                      <span className="font-semibold text-gray-800 bg-yellow-200 px-1 rounded">
                        25 free abondoned Cart Calls
                      </span>{" "}
                      <span className="hidden sm:inline">
                        + priority access
                      </span>
                      <span className="sm:hidden">+ access</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="relative bg-black text-white py-6 sm:py-8 overflow-hidden">
        {/* Animated footer background patterns */}
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute top-2 left-16 w-3 h-3 bg-gray-600 rounded-full animate-ping opacity-40"
            style={{ animationDelay: "1s", animationDuration: "4s" }}
          ></div>
          <div
            className="absolute bottom-4 right-20 w-2 h-2 bg-gray-500 rounded-full animate-pulse opacity-30"
            style={{ animationDelay: "2s", animationDuration: "3s" }}
          ></div>
          <div
            className="absolute top-4 right-1/4 w-4 h-4 bg-gray-600 transform rotate-45 animate-spin opacity-20"
            style={{ animationDuration: "12s" }}
          ></div>
          <div
            className="absolute bottom-2 left-1/3 w-2.5 h-2.5 bg-gray-700 rounded-full animate-bounce opacity-25"
            style={{ animationDelay: "3s", animationDuration: "5s" }}
          ></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-center animate-on-load animate-slide-in-up animation-delay-800 space-y-4 md:space-y-0">
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="flex items-center">
                <Image
                  src="/logo-light.svg"
                  alt="Skiddly"
                  width={128}
                  height={34}
                  className="h-5 sm:h-6 w-auto"
                />
              </div>
              <span className="text-white text-sm text-center sm:text-left">
                © 2025 Skiddly. All rights reserved.
              </span>
            </div>

            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-6 text-center">
              <Link
                href="/privacy-policies"
                className="text-white hover:text-gray-300 transition-colors text-sm"
              >
                Privacy Policies
              </Link>
              <Link
                href="/terms-and-conditions"
                className="text-white hover:text-gray-300 transition-colors text-sm"
              >
                Terms & Conditions
              </Link>
              <Link
                href="/contact"
                className="text-white hover:text-gray-300 transition-colors text-sm"
              >
                Contact
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
