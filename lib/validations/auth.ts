import z from "zod";

export const loginSchema = z.object({
  identifier: z
    .string({ error: "Username or email are required" })
    .trim()
    .min(3, "Username or email must be at least 3 characters")
    .max(255, "Username or email must be at most 255 characters"),
  password: z
    .string({ error: "Password is required" })
    .trim()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must be at most 100 characters"),
});
export const registerSchema = z.object({
    username:z
    .string({error:"Username are required"})
    .trim()
    .min(3,"Username must be at least 3 characters")
    .max(30,"Username must be at most 30 characters")
    .regex(/^[a-zA-Z0-9_.]+$/,"Username can only contain letters, numbers, underscores, and hyphens"),
    email:z
    .string({error:"Email are required"})
    .trim()
    .toLowerCase()
    .email("Invalid email address"),
    password:z
    .string({error:"Password are required"})
    .min(8,"Password must be least 8 characters")
    .max(100,"Password must be under 100 characters")
})
export const emailThemeSchema = z
  .object({
    h: z.number().min(0).max(360),
    s: z.number().min(0).max(100),
    b: z.number().min(10).max(100),
    mode: z.enum(["light", "dark"]).optional(),
  })
  .optional();

export const forgotPasswordSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Invalid email address"),
  theme: emailThemeSchema,
});

export const verifyOtpSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Invalid email address"),
  otp: z
    .string({ error: "OTP is required" })
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset session is missing or expired"),
    password: z
      .string({ error: "Password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password must be under 100 characters"),
    confirmPassword: z.string({ error: "Please confirm your password" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const registerFormSchema = registerSchema
  .extend({
    confirmPassword: z.string({ error: "Please verify your password" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>
export type RegisterFormInput = z.infer<typeof registerFormSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>