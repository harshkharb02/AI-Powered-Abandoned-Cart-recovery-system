import Image from "next/image";
import Link from "next/link";

export default function TermsAndConditions() {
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
              Terms and Conditions
            </h1>

            <div className="bg-white/80 backdrop-blur-sm rounded-lg shadow-lg p-6 sm:p-8 space-y-6 text-gray-700">
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg border-l-4 border-blue-600 mb-6">
                <p className="text-sm text-gray-600 mb-4">
                  Last Updated: October 27, 2025
                </p>
                <p className="text-gray-700">
                  Welcome to SkiddlyAI. These Terms and Conditions ("Terms")
                  govern your access to and use of the SkiddlyAI platform,
                  services, and website located at{" "}
                  <a
                    href="https://skiddlyai.com"
                    className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                  >
                    skiddlyai.com
                  </a>{" "}
                  (collectively, the "Service"). By accessing or using our
                  Service, you agree to be bound by these Terms.
                </p>
              </div>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  1. Service Description
                </h2>
                <p className="mb-4">
                  SkiddlyAI is a voice AI agent platform designed specifically
                  for Shopify sellers. Our Service enables you to:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    Connect your Shopify and Twilio accounts to our platform
                  </li>
                  <li>Create and configure AI-powered voice agents</li>
                  <li>
                    Automatically identify and recover abandoned shopping carts
                    through personalized voice calls to customers
                  </li>
                  <li>
                    Access analytics and performance data related to your cart
                    recovery campaigns
                  </li>
                </ul>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  2. Account Registration and Security
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  2.1 Account Creation
                </h3>
                <p className="mb-4">
                  To use our Service, you must create an account and connect
                  your Shopify and Twilio accounts. You agree to provide
                  accurate, current, and complete information during
                  registration and to update such information to keep it
                  accurate and current.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  2.2 Account Security
                </h3>
                <p className="mb-4">
                  You are responsible for maintaining the confidentiality of
                  your account credentials and for all activities that occur
                  under your account. You agree to immediately notify us of any
                  unauthorized use of your account.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  2.3 Eligibility
                </h3>
                <p className="mb-4">
                  You must be at least 18 years old and have the legal capacity
                  to enter into these Terms. By using our Service, you represent
                  and warrant that you meet these requirements.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  3. Subscription Plans and Pricing
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  3.1 Free Trial
                </h3>
                <p className="mb-4">
                  New users are eligible for a 7-day free trial or 25 abandoned
                  cart calls (whichever comes first) without providing payment
                  information. During the trial period, you will have access to
                  the full features of our Service.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  3.2 Paid Plans
                </h3>
                <p className="mb-4">
                  After the free trial expires, continued use of the Service
                  requires subscription to a paid plan:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>
                    <strong>Starter Plan:</strong> $49 USD per month for up to
                    75 abandoned cart calls
                  </li>
                  <li>
                    Higher-tier plans are available with increased call volumes
                    and features, as detailed on our pricing page
                  </li>
                </ul>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  3.3 Billing
                </h3>
                <p className="mb-4">
                  Subscription fees are billed in advance on a monthly basis.
                  You authorize us to charge your designated payment method for
                  all applicable fees. All fees are non-refundable except as
                  expressly provided in Section 4.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  3.4 Price Changes
                </h3>
                <p className="mb-4">
                  We reserve the right to modify our pricing with 30 days'
                  notice. Price changes will not affect your current billing
                  cycle and will take effect in the subsequent billing period.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  4. Refund Policy
                </h2>
                <p className="mb-4 font-semibold">
                  Important: Refunds are only available if you are unsatisfied
                  with the quality of our Service. Refund requests must be
                  submitted within 14 days of the charge date.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  4.1 Eligibility for Refund
                </h3>
                <p className="mb-2">You may request a refund if:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>
                    You are dissatisfied with the quality of the voice AI calls
                    made by our Service
                  </li>
                  <li>
                    The Service fails to perform as described in our
                    documentation
                  </li>
                  <li>
                    You experience technical issues that prevent proper use of
                    the Service, and we are unable to resolve them
                  </li>
                </ul>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  4.2 Non-Refundable Circumstances
                </h3>
                <p className="mb-2">Refunds will not be provided for:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Change of mind or business strategy</li>
                  <li>Failure to use the Service or utilize allocated calls</li>
                  <li>Account termination due to violation of these Terms</li>
                  <li>
                    Third-party fees (Twilio charges, phone carrier costs, etc.)
                  </li>
                </ul>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  4.3 Refund Process
                </h3>
                <p className="mb-4">
                  To request a refund, contact our support team at{" "}
                  <a
                    href="mailto:support@skiddlyai.com"
                    className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                  >
                    support@skiddlyai.com
                  </a>{" "}
                  with your account details and reason for the refund request.
                  We will review your request and respond within 5 business
                  days. Approved refunds will be processed within 10 business
                  days.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  5. Data Collection, Processing, and Privacy
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  5.1 Data We Collect
                </h3>
                <p className="mb-4">
                  To provide our Service, we collect and process the following
                  data from your connected Shopify account:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Customer names, phone numbers, and email addresses</li>
                  <li>
                    Order information including products, quantities, prices,
                    and cart abandonment details
                  </li>
                  <li>Store information and settings</li>
                  <li>Call logs and conversation recordings</li>
                </ul>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  5.2 Data Security and Encryption
                </h3>
                <p className="mb-4">
                  We take data security seriously and implement
                  industry-standard security measures:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>
                    All customer order information is stored in encrypted form
                    using AES-256 encryption
                  </li>
                  <li>
                    Data transmission occurs over secure SSL/TLS connections
                  </li>
                  <li>
                    Access to customer data is restricted to authorized
                    personnel only
                  </li>
                  <li>
                    We conduct regular security audits and vulnerability
                    assessments
                  </li>
                </ul>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  5.3 GDPR Compliance
                </h3>
                <p className="mb-4">
                  SkiddlyAI is committed to compliance with the General Data
                  Protection Regulation (GDPR) and other applicable data
                  protection laws. As a data processor, we:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>
                    Process personal data only on your documented instructions
                  </li>
                  <li>
                    Ensure personnel processing data are subject to
                    confidentiality obligations
                  </li>
                  <li>
                    Implement appropriate technical and organizational security
                    measures
                  </li>
                  <li>
                    Assist you in responding to data subject requests (access,
                    deletion, portability, etc.)
                  </li>
                  <li>
                    Assist you with data breach notifications and impact
                    assessments
                  </li>
                  <li>
                    Delete or return all personal data after termination of
                    services, unless retention is required by law
                  </li>
                  <li>
                    Make available all information necessary to demonstrate
                    compliance
                  </li>
                </ul>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  5.4 Your Responsibilities as Data Controller
                </h3>
                <p className="mb-4">
                  You acknowledge that you are the data controller for your
                  customers' personal data. You are responsible for:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>
                    Obtaining proper consent from your customers for voice calls
                    and data processing
                  </li>
                  <li>Providing customers with appropriate privacy notices</li>
                  <li>
                    Ensuring compliance with applicable telemarketing and
                    privacy laws
                  </li>
                  <li>
                    Honoring data subject rights requests from your customers
                  </li>
                  <li>
                    Maintaining a lawful basis for processing customer data
                  </li>
                </ul>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  5.5 Data Retention
                </h3>
                <p className="mb-4">
                  We retain customer data for as long as your account is active
                  or as needed to provide you with our Service. Upon account
                  termination, we will delete or anonymize your data within 30
                  days, unless longer retention is required by law.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  5.6 Data Processing Agreement
                </h3>
                <p className="mb-4">
                  A Data Processing Agreement (DPA) is incorporated into these
                  Terms and governs our processing of personal data. You may
                  request a signed copy of our DPA by contacting{" "}
                  <a
                    href="mailto:privacy@skiddlyai.com"
                    className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                  >
                    privacy@skiddlyai.com
                  </a>
                  .
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  6. Third-Party Services
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  6.1 Shopify Integration
                </h3>
                <p className="mb-4">
                  Our Service requires integration with your Shopify account.
                  You must comply with Shopify's Terms of Service and API usage
                  policies. We are not responsible for any changes to Shopify's
                  API or policies that may affect our Service.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  6.2 Twilio Integration
                </h3>
                <p className="mb-4">
                  Voice calls are facilitated through Twilio. You must maintain
                  an active Twilio account and are responsible for all
                  Twilio-related charges. We are not liable for Twilio service
                  interruptions or issues.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  6.3 Third-Party Costs
                </h3>
                <p className="mb-4">
                  You are solely responsible for any costs associated with
                  third-party services including but not limited to Twilio usage
                  fees, Shopify subscription costs, and telecommunications
                  charges.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  7. Acceptable Use Policy
                </h2>
                <p className="mb-4">You agree not to use our Service to:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>
                    Violate any applicable laws, regulations, or third-party
                    rights
                  </li>
                  <li>
                    Make calls to individuals who have opted out or requested
                    not to be contacted
                  </li>
                  <li>
                    Violate do-not-call registries or telemarketing regulations
                  </li>
                  <li>
                    Engage in harassment, spam, or abusive calling practices
                  </li>
                  <li>
                    Impersonate any person or entity or misrepresent your
                    affiliation
                  </li>
                  <li>
                    Interfere with or disrupt the Service or servers/networks
                    connected to the Service
                  </li>
                  <li>
                    Attempt to gain unauthorized access to any portion of the
                    Service
                  </li>
                  <li>Use the Service for any illegal or fraudulent purpose</li>
                </ul>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  8. Intellectual Property Rights
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  8.1 Our IP
                </h3>
                <p className="mb-4">
                  The Service, including all software, algorithms, AI models,
                  text, graphics, logos, and other content, is owned by
                  SkiddlyAI and protected by intellectual property laws. You may
                  not copy, modify, distribute, or create derivative works
                  without our express written permission.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  8.2 Your Content
                </h3>
                <p className="mb-4">
                  You retain ownership of all data and content you provide to
                  the Service. By using our Service, you grant us a limited
                  license to use, process, and transmit your content solely to
                  provide and improve the Service.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  8.3 Feedback
                </h3>
                <p className="mb-4">
                  If you provide feedback or suggestions about our Service, we
                  may use that feedback without any obligation to you.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  9. Disclaimers and Limitation of Liability
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  9.1 Service Availability
                </h3>
                <p className="mb-4">
                  We strive to maintain high availability but do not guarantee
                  uninterrupted or error-free service. The Service is provided
                  "as is" and "as available" without warranties of any kind,
                  either express or implied.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  9.2 No Guarantee of Results
                </h3>
                <p className="mb-4">
                  While our Service is designed to help recover abandoned carts,
                  we make no guarantees about specific results, conversion
                  rates, or revenue increases. Results may vary based on
                  numerous factors outside our control.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  9.3 Limitation of Liability
                </h3>
                <p className="mb-4">
                  To the maximum extent permitted by law, SkiddlyAI shall not be
                  liable for any indirect, incidental, special, consequential,
                  or punitive damages, or any loss of profits or revenues,
                  whether incurred directly or indirectly, or any loss of data,
                  use, goodwill, or other intangible losses resulting from:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Your use or inability to use the Service</li>
                  <li>
                    Any unauthorized access to or use of our servers and/or any
                    personal information stored therein
                  </li>
                  <li>
                    Any interruption or cessation of transmission to or from the
                    Service
                  </li>
                  <li>
                    Any bugs, viruses, or malicious code transmitted through the
                    Service by third parties
                  </li>
                  <li>
                    Any errors or omissions in any content or for any loss or
                    damage incurred as a result of the use of any content
                    posted, emailed, transmitted, or otherwise made available
                    through the Service
                  </li>
                </ul>
                <p className="mb-4">
                  Our total liability to you for all claims arising from or
                  relating to these Terms or the Service shall not exceed the
                  amount you paid us in the 12 months preceding the claim.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  10. Indemnification
                </h2>
                <p className="mb-4">
                  You agree to indemnify, defend, and hold harmless SkiddlyAI,
                  its affiliates, officers, directors, employees, and agents
                  from any claims, damages, losses, liabilities, and expenses
                  (including reasonable attorneys' fees) arising from:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Your use of the Service</li>
                  <li>Your violation of these Terms</li>
                  <li>Your violation of any rights of another party</li>
                  <li>
                    Your failure to obtain proper consent for contacting
                    customers
                  </li>
                  <li>Your violation of applicable laws or regulations</li>
                </ul>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  11. Term and Termination
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  11.1 Term
                </h3>
                <p className="mb-4">
                  These Terms commence when you first access the Service and
                  continue until terminated by either party.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  11.2 Termination by You
                </h3>
                <p className="mb-4">
                  You may terminate your account at any time through your
                  account settings or by contacting{" "}
                  <a
                    href="mailto:ryan@skiddlyai.com"
                    className="text-blue-600 hover:text-blue-800 hover:underline font-semibold"
                  >
                    ryan@skiddlyai.com
                  </a>
                  . Termination will be effective at the end of your current
                  billing period.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  11.3 Termination by Us
                </h3>
                <p className="mb-4">
                  We may suspend or terminate your access to the Service
                  immediately, without prior notice, if:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>You breach these Terms</li>
                  <li>Your account is inactive for more than 12 months</li>
                  <li>We are required to do so by law</li>
                  <li>We decide to discontinue the Service</li>
                </ul>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  11.4 Effect of Termination
                </h3>
                <p className="mb-4">
                  Upon termination, your right to use the Service will
                  immediately cease. We will delete your data in accordance with
                  our data retention policies unless retention is required by
                  law. No refunds will be provided for any unused portion of
                  your subscription except as provided in Section 4.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  12. Changes to Terms
                </h2>
                <p className="mb-4">
                  We reserve the right to modify these Terms at any time. We
                  will notify you of material changes via email or through a
                  notice on our website at least 15 days before the changes take
                  effect. Your continued use of the Service after changes become
                  effective constitutes acceptance of the modified Terms.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  13. Governing Law and Dispute Resolution
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  13.1 Governing Law
                </h3>
                <p className="mb-4">
                  These Terms shall be governed by and construed in accordance
                  with the laws of the United States, without regard to its
                  conflict of law provisions.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  13.2 Dispute Resolution
                </h3>
                <p className="mb-4">
                  Any dispute arising from these Terms or the Service shall
                  first be attempted to be resolved through good-faith
                  negotiations. If negotiations fail, disputes shall be resolved
                  through binding arbitration in accordance with the rules of
                  the American Arbitration Association, except where prohibited
                  by law.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  14. Miscellaneous
                </h2>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  14.1 Entire Agreement
                </h3>
                <p className="mb-4">
                  These Terms constitute the entire agreement between you and
                  SkiddlyAI regarding the Service and supersede all prior
                  agreements and understandings.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  14.2 Severability
                </h3>
                <p className="mb-4">
                  If any provision of these Terms is found to be unenforceable
                  or invalid, that provision will be limited or eliminated to
                  the minimum extent necessary so that these Terms will
                  otherwise remain in full force and effect.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  14.3 Waiver
                </h3>
                <p className="mb-4">
                  No waiver of any term of these Terms shall be deemed a further
                  or continuing waiver of such term or any other term.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  14.4 Assignment
                </h3>
                <p className="mb-4">
                  You may not assign or transfer these Terms or your rights
                  hereunder without our prior written consent. We may assign
                  these Terms without restriction.
                </p>

                <h3
                  className="text-xl font-semibold mb-3 mt-4"
                  style={{ color: "#121C90" }}
                >
                  14.5 Force Majeure
                </h3>
                <p className="mb-4">
                  Neither party shall be liable for any failure to perform due
                  to causes beyond its reasonable control, including but not
                  limited to acts of God, war, strikes, natural disasters, or
                  internet service provider failures.
                </p>
              </section>

              <section>
                <h2
                  className="text-2xl font-semibold mb-4"
                  style={{ color: "#121C90" }}
                >
                  15. Contact Information
                </h2>
                <p className="mb-4">
                  If you have any questions about these Terms or our Service,
                  please contact us:
                </p>
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg mt-4 border-l-4 border-blue-600">
                  <p className="mb-3 text-sm font-semibold text-gray-800">
                    Contact Information:
                  </p>
                  <div className="space-y-3">
                    <p className="text-sm">
                      <strong className="text-gray-700">Email:</strong>{" "}
                      <a
                        href="mailto:ryan@skiddlyai.com"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        ryan@skiddlyai.com
                      </a>
                    </p>
                    <p className="text-sm">
                      <strong className="text-gray-700">Support:</strong>{" "}
                      <a
                        href="mailto:support@skiddlyai.com"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        support@skiddlyai.com
                      </a>
                    </p>
                    <p className="text-sm">
                      <strong className="text-gray-700">
                        Privacy Inquiries:
                      </strong>{" "}
                      <a
                        href="mailto:privacy@skiddlyai.com"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        privacy@skiddlyai.com
                      </a>
                    </p>
                    <p className="text-sm">
                      <strong className="text-gray-700">Website:</strong>{" "}
                      <a
                        href="https://skiddlyai.com"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        skiddlyai.com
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
