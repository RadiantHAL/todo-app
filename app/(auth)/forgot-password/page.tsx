"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiArrowLeft, FiArrowRight, FiCheck } from "react-icons/fi";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validations/auth";
import { loadThemeFromBrowser } from "@/lib/theme";

const OTP_LENGTH = 6;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [targetEmail, setTargetEmail] = useState("");
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [otpDigits, setOtpDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [otpError, setOtpError] = useState<string | null>(null);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const emailForm = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSendOtp(values: ForgotPasswordInput) {
    setInfoMessage(null);
    setOtpError(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, theme: loadThemeFromBrowser(values.email) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      emailForm.setError("root", { message: data.error || "Failed to send OTP" });
      return;
    }

    setTargetEmail(values.email);
    setOtpDigits(Array(OTP_LENGTH).fill(""));
    setInfoMessage(data.message);
    setStep("otp");
    setTimeout(() => inputRefs.current[0]?.focus(), 50);
  }

  async function onResendOtp() {
    if (!targetEmail) return;
    setOtpError(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail, theme: loadThemeFromBrowser(targetEmail) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setOtpError(data.error || "Failed to resend OTP");
      return;
    }
    setInfoMessage("A new 6-digit OTP has been sent.");
  }

  function handleDigitChange(index: number, rawValue: string) {
    const digit = rawValue.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setOtpError(null);

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleDigitKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    setOtpError(null);
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  }

  async function onVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const otp = otpDigits.join("");
    if (otp.length !== OTP_LENGTH) {
      setOtpError("Enter the complete 6-digit OTP");
      return;
    }

    setVerifyingOtp(true);
    setOtpError(null);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, otp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.resetToken) {
        setOtpError(data.error || "Invalid OTP");
        return;
      }

      router.push(`/reset-password?token=${encodeURIComponent(data.resetToken)}`);
    } catch {
      setOtpError("Network error while verifying OTP");
    } finally {
      setVerifyingOtp(false);
    }
  }

  return (
    <div className="w-full max-w-sm border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-6 shadow-[4px_4px_0px_0px_var(--auth-shadow)]">
      <div className="border-b border-[var(--auth-border-soft)] pb-4 mb-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--auth-accent)]">
          auth / recover
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--auth-ink)] mt-1">
          {step === "email" ? "Forgot password" : "Enter OTP Code"}
        </h1>
      </div>

      {step === "email" ? (
        <>
          {emailForm.formState.errors.root && (
            <div className="mb-4 px-3 py-2 border border-red-300 bg-red-50/80 rounded-md font-mono text-xs text-red-700">
              ! {emailForm.formState.errors.root.message}
            </div>
          )}

          <form
            onSubmit={emailForm.handleSubmit(onSendOtp)}
            className="space-y-4"
            noValidate
          >
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                {...emailForm.register("email")}
                placeholder="user@example.com"
                className="w-full px-3 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)] placeholder:text-[var(--auth-ink)]/35 transition-colors"
              />
              {emailForm.formState.errors.email && (
                <p className="font-mono text-[11px] text-red-600 mt-1">
                  {emailForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={emailForm.formState.isSubmitting}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 bg-[var(--auth-ink)] hover:bg-[var(--auth-ink-hover)] text-[var(--auth-on-ink)] text-sm font-medium rounded-md disabled:opacity-50 transition-colors cursor-pointer"
            >
              <span>
                {emailForm.formState.isSubmitting ? "Sending OTP..." : "Send OTP"}
              </span>
              {!emailForm.formState.isSubmitting && <FiArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </>
      ) : (
        <>
          {infoMessage && (
            <div className="mb-4 flex items-start gap-1.5 px-3 py-2 border border-emerald-500/40 bg-emerald-500/10 rounded-md font-mono text-xs text-emerald-700 dark:text-emerald-400">
              <FiCheck className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {otpError && (
            <div className="mb-4 px-3 py-2 border border-red-300 bg-red-50/80 rounded-md font-mono text-xs text-red-700">
              ! {otpError}
            </div>
          )}

          <form onSubmit={onVerifyOtp} className="space-y-5" noValidate>
            <div className="flex items-center justify-between gap-2">
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(index, e)}
                  onPaste={handleOtpPaste}
                  aria-label={`OTP digit ${index + 1}`}
                  className="w-11 h-12 text-center font-mono text-lg font-semibold bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)] focus:ring-2 focus:ring-[var(--auth-accent)]/25 transition-all"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={verifyingOtp}
              className="w-full py-2.5 px-4 bg-[var(--auth-ink)] hover:bg-[var(--auth-ink-hover)] text-[var(--auth-on-ink)] text-sm font-medium rounded-md disabled:opacity-50 transition-colors cursor-pointer"
            >
              {verifyingOtp ? "Verifying..." : "Verify OTP"}
            </button>

            <div className="flex items-center justify-between font-mono text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setInfoMessage(null);
                  setOtpError(null);
                }}
                className="text-[var(--auth-ink)]/60 hover:text-[var(--auth-ink)] cursor-pointer"
              >
                Change email
              </button>
              <button
                type="button"
                onClick={onResendOtp}
                className="text-[var(--auth-accent)] hover:underline cursor-pointer"
              >
                Resend OTP
              </button>
            </div>
          </form>
        </>
      )}

      <p className="mt-5 pt-4 border-t border-[var(--auth-border-soft)] text-center font-mono text-xs text-[var(--auth-ink)]/60">
        <Link
          href="/login"
          className="inline-flex items-center gap-1 text-[var(--auth-ink)] font-medium underline underline-offset-4"
        >
          <FiArrowLeft className="w-3.5 h-3.5" />
          <span>Back to sign in</span>
        </Link>
      </p>
    </div>
  );
}
