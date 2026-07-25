"use client";

// This page uses the Firebase client SDK and must not be statically prerendered
export const dynamic = "force-dynamic";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createLeadSchema, type CreateLeadInput } from "@/lib/validation";
import Link from "next/link";
import clsx from "clsx";

// ── Success illustration ─────────────────────────────────────────────────────
function SuccessState() {
  return (
    <div className="flex flex-col items-center text-center py-8 animate-fade-in">
      <div className="w-16 h-16 rounded-full bg-sage-light flex items-center justify-center mb-6">
        <svg
          className="w-8 h-8"
          style={{ color: '#3D6B5C' }}
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="font-display text-3xl text-ink mb-3">
        You&apos;re on our radar.
      </h1>
      <p className="text-slate-DEFAULT max-w-xs leading-relaxed">
        We received your message and will reach out within one business day.
        Keep an eye on your inbox.
      </p>
      <Link
        href="/"
        className="mt-8 text-sm text-sage hover:text-sage-dark transition-colors"
      >
        ← Back to home
      </Link>
    </div>
  );
}

// ── Main form component ──────────────────────────────────────────────────────
export default function ApplyPage() {
  const [submitState, setSubmitState] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isDirty, isSubmitting },
  } = useForm<CreateLeadInput>({
    resolver: zodResolver(createLeadSchema),
    mode: "onBlur",
  });

  async function onSubmit(data: CreateLeadInput) {
    setSubmitState("submitting");
    setServerError(null);

    try {
      const res = await fetch("/api/leads/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Server responded with ${res.status}`);
      }

      setSubmitState("done");
    } catch (err) {
      setSubmitState("error");
      setServerError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-16 bg-fog">
      {/* Decorative background accent */}
      <div
        className="fixed inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% -10%, rgba(61,107,92,0.08) 0%, transparent 70%)",
        }}
      />

      <div className="relative w-full max-w-md">
        {/* Logo / brand mark */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-ink flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-sage-DEFAULT" />
            </div>
            <span className="font-semibold text-ink tracking-tight">Pulse</span>
          </div>
          {submitState !== "done" && (
            <>
              <h1 className="font-display text-display text-ink text-balance">
                Let&apos;s talk.
              </h1>
              <p className="mt-2 text-slate-DEFAULT text-sm">
                Tell us about yourself. We&apos;ll be in touch within one business day.
              </p>
            </>
          )}
        </div>

        {/* Form card */}
        <div className="card p-8">
          {submitState === "done" ? (
            <SuccessState />
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-5"
            >
              {/* Name */}
              <div>
                <label htmlFor="apply-name" className="label">
                  Full name <span className="text-crimson-DEFAULT">*</span>
                </label>
                <input
                  id="apply-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Jane Smith"
                  className={clsx("input", errors.name && "input-error")}
                  {...register("name")}
                />
                {errors.name && (
                  <p className="error-text">{errors.name.message}</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="apply-email" className="label">
                  Work email <span className="text-crimson-DEFAULT">*</span>
                </label>
                <input
                  id="apply-email"
                  type="email"
                  autoComplete="email"
                  placeholder="jane@company.com"
                  className={clsx("input", errors.email && "input-error")}
                  {...register("email")}
                />
                {errors.email && (
                  <p className="error-text">{errors.email.message}</p>
                )}
              </div>

              {/* Company */}
              <div>
                <label htmlFor="apply-company" className="label">
                  Company
                </label>
                <input
                  id="apply-company"
                  type="text"
                  autoComplete="organization"
                  placeholder="Acme Corp"
                  className={clsx("input", errors.company && "input-error")}
                  {...register("company")}
                />
                {errors.company && (
                  <p className="error-text">{errors.company.message}</p>
                )}
              </div>

              {/* Message */}
              <div>
                <label htmlFor="apply-message" className="label">
                  What are you looking for?
                </label>
                <textarea
                  id="apply-message"
                  rows={4}
                  placeholder="Tell us about your goals, timeline, or any specific needs…"
                  className={clsx(
                    "input resize-none",
                    errors.message && "input-error"
                  )}
                  {...register("message")}
                />
                {errors.message && (
                  <p className="error-text">{errors.message.message}</p>
                )}
              </div>

              {/* Server error */}
              {submitState === "error" && serverError && (
                <div className="rounded-md bg-crimson-light border border-crimson-DEFAULT/20 px-4 py-3 text-sm text-crimson-DEFAULT">
                  {serverError}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={submitState === "submitting" || isSubmitting}
                className="btn-primary w-full text-base py-2.5"
                id="apply-submit"
              >
                {submitState === "submitting" || isSubmitting ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Sending…
                  </>
                ) : (
                  "Send my message"
                )}
              </button>

              <p className="text-center text-xs text-slate-400">
                No spam. Your info goes straight to our sales team.
              </p>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
