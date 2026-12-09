"use client";

import { Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("from") || "/dashboard";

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
    <div className="w-full max-w-sm border border-emerald-950/25 bg-[#FAFAF9] rounded-md p-6 shadow-[4px_4px_0px_0px_rgba(6,78,59,0.12)]">
      <div className="border-b border-emerald-950/15 pb-4 mb-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-emerald-700">
          auth / sign in
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-emerald-950 mt-1">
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
          <label className="block font-mono text-[11px] uppercase tracking-wider text-emerald-950/60 mb-1.5">
            Username or Email
          </label>
          <input
            type="text"
            {...register("identifier")}
            placeholder="user or user@example.com"
            className="w-full px-3 py-2 text-sm bg-white border border-emerald-950/20 rounded-md outline-none focus:border-emerald-950 placeholder:text-emerald-950/35 transition-colors"
          />
          {errors.identifier && (
            <p className="font-mono text-[11px] text-red-600 mt-1">
              {errors.identifier.message}
            </p>
          )}
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-emerald-950/60 mb-1.5">
            Password
          </label>
          <input
            type="password"
            {...register("password")}
            placeholder="••••••••"
            className="w-full px-3 py-2 text-sm bg-white border border-emerald-950/20 rounded-md outline-none focus:border-emerald-950 placeholder:text-emerald-950/35 transition-colors"
          />
          {errors.password && (
            <p className="font-mono text-[11px] text-red-600 mt-1">
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2 px-4 bg-emerald-950 hover:bg-emerald-900 text-emerald-50 text-sm font-medium rounded-md disabled:opacity-50 transition-colors cursor-pointer"
        >
          {isSubmitting ? "Signing in..." : "Sign in →"}
        </button>
      </form>
      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-emerald-950/15" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-950/45">
          or
        </span>
        <div className="flex-1 h-px bg-emerald-950/15" />
      </div>

    
      <button
        type="button"
        onClick={() => signIn("google", { redirectTo: callbackUrl })}
        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-white border border-emerald-950/20 rounded-md text-sm font-medium text-emerald-950 hover:bg-emerald-50 transition-colors cursor-pointer"
      >
        <span className="font-mono text-xs text-emerald-700">G</span>
        Continue with Google
      </button>

      <p className="mt-5 pt-4 border-t border-emerald-950/15 text-center font-mono text-xs text-emerald-950/60">
        No account?{" "}
        <Link
          href="/register"
          className="text-emerald-950 font-medium underline underline-offset-4"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="font-mono text-xs text-emerald-950/60">loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}