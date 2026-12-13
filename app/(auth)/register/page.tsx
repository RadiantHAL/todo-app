"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";
import { FiArrowRight, FiEye, FiEyeOff } from "react-icons/fi";
import { registerFormSchema, type RegisterFormInput } from "@/lib/validations/auth";

const fields = [
  { name: "username", label: "Username", type: "text", placeholder: "johndoe" },
  { name: "email", label: "Email", type: "email", placeholder: "john@example.com" },
  { name: "password", label: "Password", type: "password", placeholder: "min 8 characters" },
  { name: "confirmPassword", label: "Verify Password", type: "password", placeholder: "re-enter password" },
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { username: "", email: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: RegisterFormInput) {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: values.username,
        email: values.email,
        password: values.password,
      }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError("root", { message: data.error || "Registration failed" });
      return;
    }

    const login = await signIn("credentials", {
      identifier: values.email,
      password: values.password,
      redirect: false,
    });

    if (login?.error) {
      router.push("/login");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-6 shadow-[4px_4px_0px_0px_var(--auth-shadow)]">
      {/* Header Block */}
      <div className="border-b border-[var(--auth-border-soft)] pb-4 mb-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--auth-accent)]">
          auth / register
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--auth-ink)] mt-1">
          Create account
        </h1>
      </div>

      {/* Root Error Block */}
      {errors.root && (
        <div className="mb-4 px-3 py-2 border border-red-300 bg-red-50/80 rounded-md font-mono text-xs text-red-700">
          ! {errors.root.message}
        </div>
      )}

      {/* Registration Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {fields.map((f) => {
          const isPassword = f.name === "password" || f.name === "confirmPassword";
          const isVisible = f.name === "password" ? showPassword : showConfirmPassword;
          const toggleVisibility = () => {
            if (f.name === "password") {
              setShowPassword((prev) => !prev);
            } else {
              setShowConfirmPassword((prev) => !prev);
            }
          };

          return (
            <div key={f.name}>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1.5">
                {f.label}
              </label>
              <div className="relative">
                <input
                  type={isPassword && isVisible ? "text" : f.type}
                  {...register(f.name)}
                  placeholder={f.placeholder}
                  className={`w-full py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)] placeholder:text-[var(--auth-ink)]/35 transition-colors ${
                    isPassword ? "pl-3 pr-10" : "px-3"
                  }`}
                />
                {isPassword && (
                  <button
                    type="button"
                    onClick={toggleVisibility}
                    aria-label={isVisible ? `Hide ${f.label.toLowerCase()}` : `Show ${f.label.toLowerCase()}`}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--auth-ink)]/55 hover:text-[var(--auth-ink)] cursor-pointer"
                  >
                    {isVisible ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                  </button>
                )}
              </div>
              {errors[f.name] && (
                <p className="font-mono text-[11px] text-red-600 mt-1">
                  {errors[f.name]?.message}
                </p>
              )}
            </div>
          );
        })}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 bg-[var(--auth-ink)] hover:bg-[var(--auth-ink-hover)] text-[var(--auth-on-ink)] text-sm font-medium rounded-md disabled:opacity-50 transition-colors cursor-pointer"
        >
          <span>{isSubmitting ? "Creating account..." : "Create account"}</span>
          {!isSubmitting && <FiArrowRight className="w-4 h-4" />}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-[var(--auth-border-soft)]" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/45">
          or
        </span>
        <div className="flex-1 h-px bg-[var(--auth-border-soft)]" />
      </div>

      {/* Google OAuth Button (Down) */}
      <button
        type="button"
        onClick={() => signIn("google", { redirectTo: "/dashboard" })}
        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-[var(--auth-surface)] border border-[var(--auth-border)] rounded-md text-sm font-medium text-[var(--auth-ink)] hover:bg-[var(--auth-soft-hover)] transition-colors cursor-pointer"
      >
        <FcGoogle className="w-4 h-4 shrink-0" aria-hidden="true" />
        Continue with Google
      </button>

      <p className="mt-5 pt-4 border-t border-[var(--auth-border-soft)] text-center font-mono text-xs text-[var(--auth-ink)]/60">
        Already have one?{" "}
        <Link
          href="/login"
          className="text-[var(--auth-ink)] font-medium underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}