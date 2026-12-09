// @vitest-environment node
import { describe, it, expect } from "vitest";
import { registerSchema, loginSchema } from "@/lib/validations/auth";

describe("Auth Validations", () => {
  it("normalizes email to lowercase and trims username", () => {
    const res = registerSchema.safeParse({
      username: "  john_doe  ",
      email: "  John@Example.COM ",
      password: "password123",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.username).toBe("john_doe");
      expect(res.data.email).toBe("john@example.com");
    }
  });

  it("rejects invalid username characters and short password", () => {
    const res = registerSchema.safeParse({
      username: "john doe!",
      email: "john@example.com",
      password: "123",
    });
    expect(res.success).toBe(false);
  });

  it("accepts username or email in loginSchema", () => {
    expect(loginSchema.safeParse({ identifier: "johndoe", password: "password123" }).success).toBe(true);
    expect(loginSchema.safeParse({ identifier: "john@example.com", password: "password123" }).success).toBe(true);
  });
});