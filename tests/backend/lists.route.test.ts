// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/lists/route";
import { PATCH, DELETE } from "@/app/api/lists/[id]/route";

const mockUserId = vi.fn();
const mockReturning = vi.fn();

vi.mock("@/lib/auth/getCurrentUser", () => ({
  getAuthenticatedUserId: () => mockUserId(),
}));

vi.mock("@/lib/db", () => ({
  db: {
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

describe("/api/lists routes", () => {
  beforeEach(() => vi.clearAllMocks());

  it("POST returns 401 when unauthenticated", async () => {
    mockUserId.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/lists", {
      method: "POST",
      body: JSON.stringify({ name: "Office" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("POST creates a box when authenticated", async () => {
    mockUserId.mockResolvedValueOnce(1);
    mockReturning.mockResolvedValueOnce([{ id: 10, userId: 1, name: "Office" }]);

    const req = new NextRequest("http://localhost:3000/api/lists", {
      method: "POST",
      body: JSON.stringify({ name: "Office" }),
    });
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(201);
    expect(data.box.name).toBe("Office");
  });

  it("PATCH returns 400 for invalid box ID", async () => {
    mockUserId.mockResolvedValueOnce(1);
    const req = new NextRequest("http://localhost:3000/api/lists/abc", {
      method: "PATCH",
      body: JSON.stringify({ name: "Home" }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: "abc" }) });
    expect(res.status).toBe(400);
  });

  it("DELETE returns 404 when box is not found", async () => {
    mockUserId.mockResolvedValueOnce(1);
    mockReturning.mockResolvedValueOnce([]);
    const req = new NextRequest("http://localhost:3000/api/lists/99", {
      method: "DELETE",
    });
    const res = await DELETE(req, { params: Promise.resolve({ id: "99" }) });
    expect(res.status).toBe(404);
  });
});
