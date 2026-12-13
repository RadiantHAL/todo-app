// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/todos/route";
import { PATCH, DELETE } from "@/app/api/todos/[id]/route";

const mockUserId = vi.fn();
const mockWhereSelect = vi.fn();
const mockLimit = vi.fn();
const mockReturning = vi.fn();

vi.mock("@/lib/auth/getCurrentUser", () => ({
  getAuthenticatedUserId: () => mockUserId(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: (...args: unknown[]) => {
          const res = mockWhereSelect(...args);
          if (Array.isArray(res)) return res;
          return { limit: mockLimit };
        },
      }),
    }),
    insert: () => ({
      values: () => ({
        returning: mockReturning,
      }),
    }),
    update: () => ({
      set: () => ({
        where: () => ({
          returning: mockReturning,
        }),
      }),
    }),
    delete: () => ({
      where: () => ({
        returning: mockReturning,
      }),
    }),
  },
}));

describe("/api/todos & /api/todos/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("POST /api/todos returns 401 when unauthenticated", async () => {
    mockUserId.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/todos", {
      method: "POST",
      body: JSON.stringify({ todoId: 1, title: "Test" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("POST /api/todos rejects bulk create if user does not own all target boxes", async () => {
    mockUserId.mockResolvedValueOnce(1);
    mockWhereSelect.mockResolvedValueOnce([{ id: 1 }]);

    const req = new NextRequest("http://localhost:3000/api/todos", {
      method: "POST",
      body: JSON.stringify({
        items: [
          { todoId: 1, title: "Mine" },
          { todoId: 99, title: "Not mine" },
        ],
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  it("PATCH /api/todos/[id] returns 400 for empty update body", async () => {
    mockUserId.mockResolvedValueOnce(1);
    const req = new NextRequest("http://localhost:3000/api/todos/1", {
      method: "PATCH",
      body: JSON.stringify({}),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: "1" }) });
    expect(res.status).toBe(400);
  });

  it("DELETE /api/todos/[id] returns 400 for invalid id", async () => {
    mockUserId.mockResolvedValueOnce(1);
    const req = new NextRequest("http://localhost:3000/api/todos/bad", {
      method: "DELETE",
    });
    const res = await DELETE(req, { params: Promise.resolve({ id: "bad" }) });
    expect(res.status).toBe(400);
  });
});
