import { getAuthFromRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  try {
    await db.borrowRequest.updateMany({
      where: {
        status: "APPROVED",
        returnDate: { lt: new Date() },
        overdueFlag: false,
      },
      data: {
        overdueFlag: true,
      },
    });

    const [
      totalEquipment,
      borrowedItems,
      availableAggregate,
      overdueItems,
      mostBorrowed,
      userUsage,
    ] = await Promise.all([
      db.equipment.count(),
      db.borrowRequest.count({
        where: {
          status: "APPROVED",
        },
      }),
      db.equipment.aggregate({
        _sum: {
          availableQuantity: true,
        },
      }),
      db.borrowRequest.count({
        where: {
          status: "APPROVED",
          overdueFlag: true,
        },
      }),
      db.borrowRequest.groupBy({
        by: ["equipmentId"],
        _count: { _all: true },
        orderBy: { _count: { id: "desc" } },
        take: 5,
        where: {
          status: {
            in: ["APPROVED", "RETURNED"],
          },
        },
      }),
      db.borrowRequest.groupBy({
        by: ["userId"],
        _count: { _all: true },
        orderBy: { _count: { id: "desc" } },
        take: auth.role === "ADMIN" ? 5 : 10,
        where: auth.role === "ADMIN" ? {} : { userId: auth.userId },
      }),
    ]);

    const equipmentIds = mostBorrowed.map((item: { equipmentId: string }) => item.equipmentId);
    const userIds = userUsage.map((item: { userId: string }) => item.userId);

    const [equipmentList, usersList] = await Promise.all([
      db.equipment.findMany({
        where: { id: { in: equipmentIds } },
        select: { id: true, name: true, category: true },
      }),
      db.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, fullName: true, email: true },
      }),
    ]);

    const mostBorrowedEquipment = mostBorrowed.map((row: { equipmentId: string; _count: { _all: number } }) => ({
      equipmentId: row.equipmentId,
      borrowCount: row._count._all,
      equipment: equipmentList.find((equipment: { id: string }) => equipment.id === row.equipmentId) ?? null,
    }));

    const usagePerUser = userUsage.map((row: { userId: string; _count: { _all: number } }) => ({
      userId: row.userId,
      usageCount: row._count._all,
      user: usersList.find((user: { id: string }) => user.id === row.userId) ?? null,
    }));

    const overdueList = await db.borrowRequest.findMany({
      where: {
        status: "APPROVED",
        overdueFlag: true,
      },
      include: {
        user: { select: { fullName: true, email: true } },
        equipment: { select: { name: true } },
      },
      orderBy: { returnDate: "asc" },
      take: 10,
    });

    return ok({
      totals: {
        totalEquipment,
        borrowedItems,
        availableItems: availableAggregate._sum.availableQuantity ?? 0,
        overdueItems,
      },
      mostBorrowedEquipment,
      usagePerUser,
      overdueList,
    });
  } catch {
    return ok({
      totals: {
        totalEquipment: 0,
        borrowedItems: 0,
        availableItems: 0,
        overdueItems: 0,
      },
      mostBorrowedEquipment: [],
      usagePerUser: [],
      overdueList: [],
      warning: "Database unavailable. Showing empty dashboard.",
    });
  }
}
