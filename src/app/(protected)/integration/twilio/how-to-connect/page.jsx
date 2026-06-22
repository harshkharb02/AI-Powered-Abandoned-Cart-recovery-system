"use client";

import Link from "next/link";
import { FiArrowLeft, FiCheckCircle, FiExternalLink } from "react-icons/fi";

const steps = [
  {
    title: "Collect your Twilio credentials",
    details: [
      "Sign in to the Twilio Console.",
      "Copy the Account SID and Auth Token from the Project Dashboard.",
      "If you cannot see the Auth Token, click the eye icon to reveal it.",
    ],
    reference: {
      label: "Where to find your Account SID",
      href: "https://help.twilio.com/articles/14726256820123-What-is-a-Twilio-Account-SID-and-where-can-I-find-it-",
    },
  },
  {
    title: "Provision or choose a phone number",
    details: [
      "Purchase a Voice-capable phone number inside Twilio or reuse an existing one.",
      "Confirm that Voice is enabled for the number and note the E.164 format (e.g. +1XXXYYYZZZZ).",
    ],
    reference: {
      label: "Buy a number in Twilio",
      href: "https://www.twilio.com/docs/phone-numbers",
    },
  },
  {
    title: "Configure the webhook",
    details: [
      "Within the Twilio console, open the phone number's configuration panel.",
      "Under Voice webhook, set the request URL to https://app.skiddlyai.com/api/twilio/webhook and choose HTTP POST.",
      "Save the configuration.",
    ],
  },
  {
    title: "Connect inside Skiddly",
    details: [
      "Return to the Skiddly dashboard and open Integration → Twilio.",
      "Click “Connect Twilio” and paste the Account SID, Auth Token, and phone number.",
      "Submit the form; you should receive a confirmation toast once the number is validated.",
    ],
  },
];

export default function TwilioHowToConnectPage() {
  return (
    <div className="px-4 py-6 sm:px-8">
      <div className="max-w-3xl space-y-8">
        <div className="flex items-center gap-3">
          <Link
            href="/integration/twilio"
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            <FiArrowLeft className="h-4 w-4" />
            Back to Twilio Integration
          </Link>
        </div>

        <header className="space-y-2">
          <h1 className="text-2xl font-semibold text-[#0F172A]">
            How to Connect Your Twilio Account
          </h1>
          <p className="text-sm text-[#475569]">
            Follow these steps to link Twilio with Skiddly and enable outbound
            calling for your agents.
          </p>
        </header>

        <ol className="space-y-6">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <span className="mt-1 inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-sm font-semibold text-[#4338CA]">
                  {index + 1}
                </span>
                <div className="space-y-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#1E293B]">
                      {step.title}
                    </h2>
                  </div>
                  <ul className="space-y-2">
                    {step.details.map((detail) => (
                      <li
                        key={detail}
                        className="flex items-start gap-2 text-sm text-[#475569]"
                      >
                        <FiCheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#16A34A]" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                  {step.reference && (
                    <div>
                      <a
                        href={step.reference.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        {step.reference.label}
                        <FiExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <footer className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#334155]">
          Need help? Email{" "}
          <a
            href="mailto:support@skiddlyai.com"
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            support@skiddlyai.com
          </a>{" "}
          and we can walk through the setup with you.
        </footer>
      </div>
    </div>
  );
}

