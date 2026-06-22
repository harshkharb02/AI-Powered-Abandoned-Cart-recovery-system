import Image from "next/image";
import Link from "next/link";

export default function PrivacyPolicies() {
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
        </div>

        {/* Header */}
        <header className="pt-4 sm:pt-8 pb-4">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between">
              <Link href="/">
                <Image
                  src="/logo.svg"
                  alt="Skiddly"
                  width={128}
                  height={34}
                  className="h-6 sm:h-8 w-auto cursor-pointer"
                />
              </Link>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="container mx-auto px-4 py-8 sm:py-16">
          <div className="max-w-4xl mx-auto">
            <h1
              className="text-3xl sm:text-4xl font-bold mb-8"
              style={{ color: "#121C90" }}
            >
              Privacy Policy
            </h1>

            <div className="bg-white/80 backdrop-blur-sm rounded-lg shadow-lg p-6 sm:p-8 space-y-6 text-gray-700">
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg border-l-4 border-blue-600">
                <p className="text-sm text-gray-700 mb-4">
                  This privacy policy is applicable to the Skiddly AI Platform
                  (hereinafter referred to as "Application") for mobile devices,
                  which was developed by{" "}
                  <strong className="text-blue-900">
                    Neobound Technology Private Limited
                  </strong>{" "}
                  (hereinafter referred to as "Service Provider") as a
                  Commercial service. This service is provided "AS IS".
                </p>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                  <p className="text-sm font-semibold text-gray-800 mb-3">
                    Questions? We're here to help:
                  </p>
                  <div className="space-y-2">
                    <p className="text-sm text-gray-700">
                      <strong>Email:</strong>{" "}
                      <a
                        href="mailto:sales@neobound.ai, ryan@skiddlyai.com"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        sales@neobound.ai, ryan@skiddlyai.com
                      </a>
                    </p>
                    <p className="text-sm text-gray-700">
                      <strong>Phone:</strong>{" "}
                      <a
                        href="tel:+918120926612"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        +91-8120926612
                      </a>
                    </p>
                  </div>
                </div>
              </div>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  What information does the Application obtain and how is it
                  used?
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  User Provided Information
                </h3>
                <p className="mb-4">
                  The Application acquires the information you supply when you
                  download and register the Application. Registration with the
                  Service Provider is not mandatory. However, bear in mind that
                  you might not be able to utilize some of the features offered
                  by the Application unless you register with them.
                </p>
                <p className="mb-4">
                  The Service Provider may also use the information you provided
                  them to contact you from time to time to provide you with
                  important information, required notices and marketing
                  promotions.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  Automatically Collected Information
                </h3>
                <p className="mb-4">
                  In addition, the Application may collect certain information
                  automatically, including, but not limited to, the type of
                  mobile device you use, your mobile devices unique device ID,
                  the IP address of your mobile device, your mobile operating
                  system, the type of mobile Internet browsers you use, and
                  information about the way you use the Application.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  Does the Application collect precise real time location
                  information of the device?
                </h2>
                <p className="mb-4">
                  This Application does not gather precise information about the
                  location of your mobile device/Desktop device.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  Do third parties see and/or have access to information
                  obtained by the Application?
                </h2>
                <p className="mb-4">
                  Only aggregated, anonymized data is periodically transmitted
                  to external services to aid the Service Provider in improving
                  the Application and their service. The Service Provider may
                  share your information with third parties in the ways that are
                  described in this privacy statement.
                </p>

                <p className="mb-4">
                  Please note that the Application utilizes third-party services
                  that have their own Privacy Policy about handling data. Below
                  are the links to the Privacy Policy of the third-party service
                  providers used by the Application:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Google Analytics</li>
                  <li>Shopify</li>
                  <li>Twilio</li>
                </ul>

                <p className="mb-4">
                  The Service Provider may disclose User Provided and
                  Automatically Collected Information:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>
                    as required by law, such as to comply with a subpoena, or
                    similar legal process;
                  </li>
                  <li>
                    when they believe in good faith that disclosure is necessary
                    to protect their rights, protect your safety or the safety
                    of others, investigate fraud, or respond to a government
                    request;
                  </li>
                  <li>
                    with their trusted services providers who work on their
                    behalf, do not have an independent use of the information we
                    disclose to them, and have agreed to adhere to the rules set
                    forth in this privacy statement.
                  </li>
                </ul>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  What are my opt-out rights?
                </h2>
                <p className="mb-4">
                  You can halt all collection of information by the Application
                  easily by sending us an email{" "}
                  <a
                    href="mailto:ryan@skiddlyai.com"
                    className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                  >
                    ryan@skiddlyai.com
                  </a>
                  . You may use the standard delete account processes as may be
                  available as part of your dashboard or via emailing us the
                  same.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  Data Retention Policy, Managing Your Information
                </h2>
                <p className="mb-4">
                  The Service Provider will retain User Provided data for as
                  long as you use the Application and for a reasonable time
                  thereafter. The Service Provider will retain Automatically
                  Collected information for up to 24 months and thereafter may
                  store it in aggregate. If you'd like the Service Provider to
                  delete User Provided Data that you have provided via the
                  Application, please contact them at{" "}
                  <a
                    href="mailto:ryan@skiddlyai.com"
                    className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                  >
                    ryan@skiddlyai.com
                  </a>{" "}
                  and we will respond in a reasonable time. Please note that
                  some or all of the User Provided Data may be required in order
                  for the Application to function properly.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  Children
                </h2>
                <p className="mb-4">
                  The Service Provider does not use the Application to knowingly
                  solicit data from or market to children under the age of 13.
                </p>
                <p className="mb-4">
                  The Application does not address anyone under the age of 13.
                  The Service Provider does not knowingly collect personally
                  identifiable information from children under 13 years of age.
                  In the case the Service Provider discover that a child under
                  13 has provided personal information, the Service Provider
                  will immediately delete this from their servers. If you are a
                  parent or guardian and you are aware that your child has
                  provided us with personal information, please contact the
                  Service Provider ({""}
                  <a
                    href="mailto:ryan@skiddlyai.com"
                    className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                  >
                    ryan@skiddlyai.com
                  </a>
                  {""}) so that they will be able to take the necessary actions.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  Security
                </h2>
                <p className="mb-4">
                  The Service Provider are concerned about safeguarding the
                  confidentiality of your information. The Service Provider
                  provide physical, electronic, and procedural safeguards to
                  protect information we process and maintain. For example, we
                  limit access to this information to authorized employees and
                  contractors who need to know that information in order to
                  operate, develop or improve their Application. Please be aware
                  that, although we endeavor provide reasonable security for
                  information we process and maintain, no security system can
                  prevent all potential security breaches.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  Changes
                </h2>
                <p className="mb-4">
                  This Privacy Policy may be updated from time to time for any
                  reason. The Service Provider will notify you of any changes to
                  the Privacy Policy by updating this page with the new Privacy
                  Policy. You are advised to consult this Privacy Policy
                  regularly for any changes, as continued use is deemed approval
                  of all changes.
                </p>
                <p className="mb-4">
                  This privacy policy is effective as of{" "}
                  <strong>2025-10-01</strong>
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  Your Consent
                </h2>
                <p className="mb-4">
                  By using the Application, you are giving your consent to the
                  Service Provider processing of your information as set forth
                  in this Privacy Policy now and as amended by us. "Processing,"
                  means using cookies on a computer/hand held device or using or
                  touching information in any way, including, but not limited
                  to, collecting, storing, deleting, using, combining and
                  disclosing information.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  Contact us
                </h2>
                <p className="mb-4">
                  If you have any questions regarding privacy while using the
                  Application, or have questions about the practices, please
                  contact the Service Provider via email at{" "}
                  <a
                    href="mailto:ryan@skiddlyai.com"
                    className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                  >
                    ryan@skiddlyai.com
                  </a>
                  .
                </p>
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg mt-4 border-l-4 border-blue-600">
                  <p className="mb-3 text-sm font-semibold text-gray-800">
                    Contact Information:
                  </p>
                  <div className="space-y-3">
                    <p className="text-sm">
                      <strong className="text-gray-700">Email:</strong>{" "}
                      <a
                        href="mailto:sales@neobound.ai"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        sales@neobound.ai
                      </a>
                      {", "}
                      <a
                        href="mailto:ryan@skiddlyai.com"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        ryan@skiddlyai.com
                      </a>
                    </p>
                    <p className="text-sm">
                      <strong className="text-gray-700">Phone:</strong>{" "}
                      <a
                        href="tel:+918120926612"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        +91-8120926612
                      </a>
                    </p>
                  </div>
                </div>
              </section>

              <div className="mt-8 pt-6 border-t border-gray-300">
                <Link href="/">
                  <button
                    className="text-white px-6 py-2 font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:opacity-90"
                    style={{ backgroundColor: "#121C90" }}
                  >
                    Back to Home
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="relative bg-black text-white py-6 sm:py-8 overflow-hidden mt-12">
          <div className="absolute inset-0 pointer-events-none">
            <div
              className="absolute top-2 left-16 w-3 h-3 bg-gray-600 rounded-full animate-ping opacity-40"
              style={{ animationDelay: "1s", animationDuration: "4s" }}
            ></div>
            <div
              className="absolute bottom-4 right-20 w-2 h-2 bg-gray-500 rounded-full animate-pulse opacity-30"
              style={{ animationDelay: "2s", animationDuration: "3s" }}
            ></div>
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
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
                  Privacy Policy
                </Link>
                <Link
                  href="/terms-and-conditions"
                  className="text-white hover:text-gray-300 transition-colors text-sm"
                >
                  Terms & Conditions
                </Link>
                <a
                  href="#"
                  className="text-white hover:text-gray-300 transition-colors text-sm"
                >
                  Contact Us
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
