import z from "zod";

export const loginSchema = z.object({
  identifier: z
    .string({ error: "Username or email are required" })
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters"),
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
export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>