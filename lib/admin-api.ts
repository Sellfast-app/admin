import { NextRequest, NextResponse } from "next/server";
import { requestAdminAuth, type AuthResult } from "./admin-auth";
import { adminEndpoints, normalizeAdminEnvelope } from "./admin-endpoints";

export const ADMIN_COOKIE = "admin_token";
export const isAdminAuthEnabled = () => true;

export function getApiBaseUrl(): string | null {
  return process.env.ADMIN_API_BASE_URL?.trim().replace(/\/+$/, "") || null;
}

export function hasAdminSession(request: NextRequest): boolean {
  return Boolean(request.cookies.get(ADMIN_COOKIE)?.value);
}

export async function loginAdmin(email: string, password: string): Promise<AuthResult> {
  const base = getApiBaseUrl();
  return base ? requestAdminAuth(base, "login", { email, password }) :
    { ok: false, status: 503, message: "Admin authentication is not configured." };
}

export async function fetchAdminProfile(token: string): Promise<AuthResult> {
  const base = getApiBaseUrl();
  return base ? requestAdminAuth(base, "me", { token }) :
    { ok: false, status: 503, message: "Admin authentication is not configured." };
}

/** Tokens and internal secrets stay in the server-side proxy. */
export async function forwardToUpstream(
  request: NextRequest,
  options: { body?: unknown; timeoutMs?: number; requireInternalSecret?: boolean } = {},
): Promise<NextResponse> {
  const fail = (status: number, message: string) =>
    NextResponse.json({ status: "error", message, data: null }, { status });
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) return fail(401, "Admin authentication required");
  const base = getApiBaseUrl();
  if (!base) return fail(503, "Admin API is not configured");
  const internalSecret = process.env.INTERNAL_SECRET?.trim();
  if (options.requireInternalSecret && !internalSecret) {
    return fail(503, "Coupon API is not configured: INTERNAL_SECRET is missing");
  }
  const profile = await fetchAdminProfile(token);
  if (!profile.ok) return fail(profile.status, profile.message ?? "Admin authentication required");

  const path = request.nextUrl.pathname.replace(/^\/api\/admin\/?/, "");
  const posRequestMatch = path.match(/^pos-requests\/([0-9a-f-]{36})$/i);
  const suspendUserMatch = path.match(/^users\/([0-9a-f-]{36})\/suspend$/i);
  const userDetailMatch = path.match(/^users\/([0-9a-f-]{36})$/i);
  const upstreamPath = adminEndpoints[path] || (posRequestMatch
    ? `/admin/pos-requests/${encodeURIComponent(posRequestMatch[1])}`
    : suspendUserMatch
      ? `/admin/users/${encodeURIComponent(suspendUserMatch[1])}/suspend`
      : userDetailMatch
        ? `/admin/users/${encodeURIComponent(userDetailMatch[1])}`
        : undefined);
  if (!upstreamPath) return fail(501, "This endpoint is awaiting a confirmed backend contract");
  try {
    const response = await fetch(`${base}${upstreamPath}${request.nextUrl.search}`, {
      method: request.method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(internalSecret ? { "X-Internal-Secret": internalSecret } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) :
        !["GET", "HEAD"].includes(request.method) ? await request.text() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs ?? 15000),
    });
    if (!response.ok) return fail(response.status, `Admin API request failed (${response.status})`);
    const text = await response.text();
    if (!text) return NextResponse.json({ status: "success", message: "OK", data: null });
    const parsed = normalizeAdminEnvelope(JSON.parse(text));
    if (parsed.status && parsed.status !== "success") return fail(502, "Admin API reported a failed request");
    return NextResponse.json({
      status: parsed.status ?? "success",
      message: parsed.message ?? "OK",
      data: Object.prototype.hasOwnProperty.call(parsed, "data") ? parsed.data : parsed,
      ...(parsed.meta !== undefined ? { meta: parsed.meta } : {}),
      ...(parsed.summary !== undefined ? { summary: parsed.summary } : {}),
    });
  } catch (error) {
    const timeout = error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name);
    return fail(timeout ? 504 : 502, timeout ? "Admin API request timed out" : "Unable to read the admin API response");
  }
}
