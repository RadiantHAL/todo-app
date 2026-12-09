"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { registerSchema, type RegisterInput } from "@/lib/validations/auth";

const fields = [
  { name: "username", label: "Username", type: "text", placeholder: "johndoe" },
  { name: "email", label: "Email", type: "email", placeholder: "john@example.com" },
  { name: "password", label: "Password", type: "password", placeholder: "min 8 characters" },
] as const;

export default function RegisterPage() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", email: "", password: "" },
  });

  async function onSubmit(values: RegisterInput) {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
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
    <div className="w-full max-w-sm border border-emerald-950/25 bg-[#FAFAF9] rounded-md p-6 shadow-[4px_4px_0px_0px_rgba(6,78,59,0.12)]">
      {/* Header Block */}
      <div className="border-b border-emerald-950/15 pb-4 mb-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-emerald-700">
          auth / register
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-emerald-950 mt-1">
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
        {fields.map((f) => (
          <div key={f.name}>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-emerald-950/60 mb-1.5">
              {f.label}
            </label>
            <input
              type={f.type}
              {...register(f.name)}
              placeholder={f.placeholder}
              className="w-full px-3 py-2 text-sm bg-white border border-emerald-950/20 rounded-md outline-none focus:border-emerald-950 placeholder:text-emerald-950/35 transition-colors"
            />
            {errors[f.name] && (
              <p className="font-mono text-[11px] text-red-600 mt-1">
                {errors[f.name]?.message}
              </p>
            )}
          </div>
        ))}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2 px-4 bg-emerald-950 hover:bg-emerald-900 text-emerald-50 text-sm font-medium rounded-md disabled:opacity-50 transition-colors cursor-pointer"
        >
          {isSubmitting ? "Creating account..." : "Create account →"}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-emerald-950/15" />
        <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-950/45">
          or
        </span>
        <div className="flex-1 h-px bg-emerald-950/15" />
      </div>

      {/* Google OAuth Button (Down) */}
      <button
        type="button"
        onClick={() => signIn("google", { redirectTo: "/dashboard" })}
        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-white border border-emerald-950/20 rounded-md text-sm font-medium text-emerald-950 hover:bg-emerald-50 transition-colors cursor-pointer"
      >
        <span className="font-mono text-xs text-emerald-700">G</span>
        Continue with Google
      </button>

      <p className="mt-5 pt-4 border-t border-emerald-950/15 text-center font-mono text-xs text-emerald-950/60">
        Already have one?{" "}
        <Link
          href="/login"
          className="text-emerald-950 font-medium underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}