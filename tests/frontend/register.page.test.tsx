import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RegisterPage from "@/app/(auth)/register/page";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockSignIn = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

vi.mock("next-auth/react", () => ({
  signIn: (...args: unknown[]) => mockSignIn(...args),
}));

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it("registers and auto-logs in on valid submission", async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);
    mockSignIn.mockResolvedValueOnce({ error: null });

    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByPlaceholderText("johndoe"), "johndoe");
    await user.type(screen.getByPlaceholderText("john@example.com"), "john@example.com");
    await user.type(screen.getByPlaceholderText("min 8 characters"), "password123");
    await user.type(screen.getByPlaceholderText("re-enter password"), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(global.fetch).toHaveBeenCalledWith("/api/auth/register", expect.any(Object));
    expect(mockSignIn).toHaveBeenCalledWith("credentials", {
      identifier: "john@example.com",
      password: "password123",
      redirect: false,
    });
    expect(mockPush).toHaveBeenCalledWith("/dashboard");
  });

  it("displays server error if email is already taken", async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Username or email already in use" }),
    } as Response);

    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByPlaceholderText("johndoe"), "johndoe");
    await user.type(screen.getByPlaceholderText("john@example.com"), "john@example.com");
    await user.type(screen.getByPlaceholderText("min 8 characters"), "password123");
    await user.type(screen.getByPlaceholderText("re-enter password"), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/username or email already in use/i)).toBeInTheDocument();
  });

  it("shows error when passwords do not match", async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByPlaceholderText("johndoe"), "johndoe");
    await user.type(screen.getByPlaceholderText("john@example.com"), "john@example.com");
    await user.type(screen.getByPlaceholderText("min 8 characters"), "password123");
    await user.type(screen.getByPlaceholderText("re-enter password"), "different123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});