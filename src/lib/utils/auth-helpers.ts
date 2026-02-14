import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { verifyExtensionToken } from "./jwt";
import { NextRequest } from "next/server";

/**
 * Get the current session user from Better Auth (for dashboard routes)
 */
export async function getSessionUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session?.user ?? null;
}

/**
 * Get the userId from extension bearer token (for extension API routes)
 */
export function getExtensionUserId(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7);
  const payload = verifyExtensionToken(token);
  return payload?.userId ?? null;
}
