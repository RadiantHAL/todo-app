import { signOut } from "next-auth/react";

let signingOut = false;

export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status === 401 && typeof window !== "undefined" && !signingOut) {
    signingOut = true;
    await signOut({ redirectTo: "/login" });
  }
  return res;
}
