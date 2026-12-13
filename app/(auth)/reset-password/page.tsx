"use client";

import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FiArrowLeft, FiArrowRight, FiCheck, FiEye, FiEyeOff } from "react-icons/fi";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/lib/validations/auth";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordInput) {
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, token }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError("root", { message: data.error || "Failed to reset password" });
      return;
    }

    setDone(true);
    setTimeout(() => {
      router.push("/login");
    }, 1200);
  }

  return (
    <div className="w-full max-w-sm border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-6 shadow-[4px_4px_0px_0px_var(--auth-shadow)]">
      <div className="border-b border-[var(--auth-border-soft)] pb-4 mb-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--auth-accent)]">
          auth / new password
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--auth-ink)] mt-1">
          Set new password
        </h1>
      </div>

      {!token && (
        <div className="mb-4 px-3 py-2 border border-red-300 bg-red-50/80 rounded-md font-mono text-xs text-red-700">
          ! Reset session is missing. Please verify your OTP first.
        </div>
      )}

      {errors.root && (
        <div className="mb-4 px-3 py-2 border border-red-300 bg-red-50/80 rounded-md font-mono text-xs text-red-700">
          ! {errors.root.message}
        </div>
      )}

      {done && (
        <div className="mb-4 flex items-center gap-1.5 px-3 py-2 border border-emerald-500/40 bg-emerald-500/10 rounded-md font-mono text-xs text-emerald-700 dark:text-emerald-400">
          <FiCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Password updated! Redirecting to sign in...</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <input type="hidden" {...register("token")} value={token} />

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1.5">
            New Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              {...register("password")}
              placeholder="min 8 characters"
              className="w-full pl-3 pr-10 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)] placeholder:text-[var(--auth-ink)]/35 transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--auth-ink)]/55 hover:text-[var(--auth-ink)] cursor-pointer"
            >
              {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="font-mono text-[11px] text-red-600 mt-1">
              {errors.password.message}
            </p>
          )}
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1.5">
            Verify Password
          </label>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              {...register("confirmPassword")}
              placeholder="re-enter new password"
              className="w-full pl-3 pr-10 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)] placeholder:text-[var(--auth-ink)]/35 transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? "Hide verify password" : "Show verify password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--auth-ink)]/55 hover:text-[var(--auth-ink)] cursor-pointer"
            >
              {showConfirm ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="font-mono text-[11px] text-red-600 mt-1">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !token || done}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 bg-[var(--auth-ink)] hover:bg-[var(--auth-ink-hover)] text-[var(--auth-on-ink)] text-sm font-medium rounded-md disabled:opacity-50 transition-colors cursor-pointer"
        >
          <span>{isSubmitting ? "Updating..." : "Update password"}</span>
          {!isSubmitting && <FiArrowRight className="w-4 h-4" />}
        </button>
      </form>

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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="font-mono text-xs text-[var(--auth-ink)]/60">loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
