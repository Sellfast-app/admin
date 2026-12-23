import { NextRequest } from "next/server";
import { forwardToUpstream } from "@/lib/admin-api";

/**
 * POST /api/admin/users/{userId}/suspend
 * Upstream: POST {ADMIN_API_BASE_URL}/admin/users/{userId}/suspend
 */
export async function POST(request: NextRequest) {
  return forwardToUpstream(request);
}
