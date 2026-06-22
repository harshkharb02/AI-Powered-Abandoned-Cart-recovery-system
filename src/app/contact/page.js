"use client";

import Link from "next/link";
import { FiMail, FiMessageCircle, FiPhone, FiArrowLeft } from "react-icons/fi";

const supportOptions = [
  {
    title: "Email Support",
    description: "Reach our success team for billing or onboarding help.",
    icon: FiMail,
    action: {
      label: "support@skiddlyai.com",
      href: "mailto:support@skiddlyai.com",
    },
  },
  {
    title: "Product Feedback",
    description: "Share feature ideas and help us shape the roadmap.",
    icon: FiMessageCircle,
    action: {
      label: "feedback@skiddlyai.com",
      href: "mailto:feedback@skiddlyai.com",
    },
  },
  {
    title: "Sales & Partnerships",
    description: "Talk to us about customised plans or partnerships.",
    icon: FiPhone,
    action: {
      label: "+1 (415) 555-0198",
      href: "tel:+14155550198",
    },
  },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-purple-50">
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            <FiArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        </div>

        <header className="mb-10 space-y-3 text-center sm:text-left">
          <h1 className="text-3xl font-semibold text-[#0F172A] sm:text-4xl">
            Let’s talk
          </h1>
          <p className="text-sm text-[#475569] sm:text-base">
            Whether you need help with setup, have a question about your plan,
            or want to send ideas, we’re just a message away.
          </p>
        </header>

        <div className="grid gap-6 sm:grid-cols-2">
          {supportOptions.map((option) => {
            const Icon = option.icon;
            return (
              <div
                key={option.title}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4338CA]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="text-lg font-semibold text-[#1E293B]">
                    {option.title}
                  </h2>
                </div>
                <p className="mt-3 text-sm text-[#475569]">
                  {option.description}
                </p>
                <a
                  href={option.action.href}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  {option.action.label}
                </a>
              </div>
            );
          })}
        </div>

        <section className="mt-10 rounded-2xl bg-[#0F172A] p-6 text-white">
          <h2 className="text-xl font-semibold">Enterprise & Priority Support</h2>
          <p className="mt-2 text-sm text-gray-200">
            Need dedicated onboarding or SLA-backed support? We can set up a
            call to design the right plan for your team.
          </p>
          <a
            href="mailto:founders@skiddlyai.com?subject=Enterprise%20Support%20Request"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] shadow hover:shadow-md"
          >
            founders@skiddlyai.com
          </a>
        </section>
      </div>
    </div>
  );
}

