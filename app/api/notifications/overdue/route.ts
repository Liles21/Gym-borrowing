import { getAuthFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }
  if (auth.role !== "ADMIN") {
    return fail("Admin access required", 403);
  }

  const overdueItems = await db.borrowRequest.findMany({
    where: {
      status: "APPROVED",
      returnDate: { lt: new Date() },
    },
    include: {
      user: {
        select: {
          fullName: true,
          email: true,
        },
      },
      equipment: {
        select: {
          name: true,
        },
      },
    },
  });

  // Placeholder notification workflow; integrate your preferred provider here.
  const notifications = overdueItems.map((item: { user: { email: string }; equipment: { name: string }; returnDate: Date }) => ({
    to: item.user.email,
    message: `Overdue alert: ${item.equipment.name} should have been returned on ${item.returnDate.toDateString()}.`,
  }));

  return ok({
    message: "Notification payload generated. Connect this endpoint to SMTP/SMS provider.",
    count: notifications.length,
    notifications,
  });
}
