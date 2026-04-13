import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  if (auth.role !== "ADMIN") {
    return fail("Admin access required", 403);
  }

  const [usersResult, requestsResult] = await Promise.all([
    supabaseAdmin
      .from("User")
      .select("id, fullName, email, role, createdAt")
      .order("createdAt", { ascending: false }),
    supabaseAdmin.from("BorrowRequest").select("id, userId, status"),
  ]);

  if (usersResult.error) {
    return fail(usersResult.error.message || "Failed to load users", 503);
  }

  if (requestsResult.error) {
    return fail(requestsResult.error.message || "Failed to load user activity", 503);
  }

  const users = usersResult.data ?? [];
  const requests = requestsResult.data ?? [];

  const totalsByUser = new Map<string, { total: number; approved: number; pending: number }>();

  for (const request of requests) {
    const current = totalsByUser.get(request.userId) ?? { total: 0, approved: 0, pending: 0 };
    current.total += 1;
    if (request.status === "APPROVED") {
      current.approved += 1;
    }
    if (request.status === "PENDING") {
      current.pending += 1;
    }
    totalsByUser.set(request.userId, current);
  }

  const enrichedUsers = users.map((user) => {
    const stats = totalsByUser.get(user.id) ?? { total: 0, approved: 0, pending: 0 };
    return {
      ...user,
      requestsTotal: stats.total,
      requestsApproved: stats.approved,
      requestsPending: stats.pending,
    };
  });

  return ok({ users: enrichedUsers });
}
