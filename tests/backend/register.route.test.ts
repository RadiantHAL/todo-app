// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/auth/register/route";

const mockLimit = vi.fn();
const mockReturning = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: mockLimit,
        }),
      }),
    }),
    insert: () => ({
      values: () => ({
        returning: mockReturning,
      }),
    }),
  },
}));

describe("POST /api/auth/register", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 400 on invalid input", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username: "ab", email: "bad", password: "123" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 409 if username or email already exists", async () => {
    mockLimit.mockResolvedValueOnce([{ id: 1 }]);

    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        username: "johndoe",
        email: "john@example.com",
        password: "password123",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(409);
  });

  it("returns 201 and created user on success", async () => {
    mockLimit.mockResolvedValueOnce([]);
    mockReturning.mockResolvedValueOnce([
      { id: 1, username: "johndoe", email: "john@example.com" },
    ]);

    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        username: "johndoe",
        email: "john@example.com",
        password: "password123",
      }),
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.user.username).toBe("johndoe");
  });
});