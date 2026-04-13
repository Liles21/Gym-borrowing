import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { equipmentSchema } from "@/lib/validators";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { randomUUID } from "crypto";
import { z } from "zod";
import { NextRequest } from "next/server";

const bulkEquipmentSchema = z.object({
  items: z.array(equipmentSchema).min(1, "At least one equipment item is required").max(50),
});

type NormalizedEquipment = z.infer<typeof equipmentSchema>;

function normalizeEquipment(item: NormalizedEquipment) {
  return {
    id: randomUUID(),
    ...item,
    imageUrl: item.imageUrl || null,
    status: item.quantity === 0 ? "OUT_OF_STOCK" : item.status,
  };
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  if (auth.role !== "ADMIN") {
    return fail("Admin access required", 403);
  }

  const body = await req.json();
  const parsed = bulkEquipmentSchema.safeParse(body);

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid payload", 400);
  }

  const items = parsed.data.items;

  if (items.some((item) => item.availableQuantity > item.quantity)) {
    return fail("Available quantity cannot exceed total quantity", 400);
  }

  try {
    const { data: created, error } = await supabaseAdmin.from("Equipment").insert(items.map(normalizeEquipment)).select("id");

    if (error) {
      return fail(error.message || "Database unavailable. Cannot create equipment right now.", 503);
    }

    return ok({ createdCount: created?.length ?? 0 }, 201);
  } catch {
    return fail("Database unavailable. Cannot create equipment right now.", 503);
  }
}