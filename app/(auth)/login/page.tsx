"use client";

import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";
import { FiArrowRight, FiEye, FiEyeOff } from "react-icons/fi";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const rawFrom = searchParams.get("from");
  const callbackUrl =
    rawFrom && rawFrom.startsWith("/") && !rawFrom.startsWith("//")
      ? rawFrom
      : "/dashboard";

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    const res = await signIn("credentials", {
      identifier: values.identifier,
      password: values.password,
      redirect: false,
    });

    if (res?.error) {
      setError("root", { message: "Invalid username/email or password" });
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-6 shadow-[4px_4px_0px_0px_var(--auth-shadow)]">
      <div className="border-b border-[var(--auth-border-soft)] pb-4 mb-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--auth-accent)]">
          auth / sign in
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--auth-ink)] mt-1">
          Welcome back
        </h1>
      </div>

      {errors.root && (
        <div className="mb-4 px-3 py-2 border border-red-300 bg-red-50/80 rounded-md font-mono text-xs text-red-700">
          ! {errors.root.message}
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1.5">
            Username or Email
          </label>
          <input
            type="text"
            {...register("identifier")}
            placeholder="user or user@example.com"
            className="w-full px-3 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)] placeholder:text-[var(--auth-ink)]/35 transition-colors"
          />
          {errors.identifier && (
            <p className="font-mono text-[11px] text-red-600 mt-1">
              {errors.identifier.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="font-mono text-[11px] text-[var(--auth-accent)] hover:underline underline-offset-4"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              {...register("password")}
              placeholder="••••••••"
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

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 bg-[var(--auth-ink)] hover:bg-[var(--auth-ink-hover)] text-[var(--auth-on-ink)] text-sm font-medium rounded-md disabled:opacity-50 transition-colors cursor-pointer"
        >
          <span>{isSubmitting ? "Signing in..." : "Sign in"}</span>
          {!isSubmitting && <FiArrowRight className="w-4 h-4" />}
        </button>
      </form>
      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-[var(--auth-border-soft)]" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/45">
          or
        </span>
        <div className="flex-1 h-px bg-[var(--auth-border-soft)]" />
      </div>

    
      <button
        type="button"
        onClick={() => signIn("google", { redirectTo: callbackUrl })}
        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-[var(--auth-surface)] border border-[var(--auth-border)] rounded-md text-sm font-medium text-[var(--auth-ink)] hover:bg-[var(--auth-soft-hover)] transition-colors cursor-pointer"
      >
        <FcGoogle className="w-4 h-4 shrink-0" aria-hidden="true" />
        Continue with Google
      </button>

      <p className="mt-5 pt-4 border-t border-[var(--auth-border-soft)] text-center font-mono text-xs text-[var(--auth-ink)]/60">
        No account?{" "}
        <Link
          href="/register"
          className="text-[var(--auth-ink)] font-medium underline underline-offset-4"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="font-mono text-xs text-[var(--auth-ink)]/60">loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}