import { getAuthFromRequest } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { equipmentSchema } from "@/lib/validators";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { randomUUID } from "crypto";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return fail("Unauthorized", 401);
  }

  try {
    const { data: equipment, error } = await supabaseAdmin
      .from("Equipment")
      .select("*")
      .order("createdAt", { ascending: false });

    if (error) {
      return ok({
        equipment: [],
        warning: "Database unavailable. Showing empty equipment list.",
      });
    }

    return ok({ equipment });
  } catch {
    return ok({
      equipment: [],
      warning: "Database unavailable. Showing empty equipment list.",
    });
  }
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
  const parsed = equipmentSchema.safeParse(body);

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid payload", 400);
  }

  const data = parsed.data;

  if (data.availableQuantity > data.quantity) {
    return fail("Available quantity cannot exceed total quantity", 400);
  }

  try {
    const payload = {
      id: randomUUID(),
      ...data,
      imageUrl: data.imageUrl || null,
      status: data.quantity === 0 ? "OUT_OF_STOCK" : data.status,
    };

    const { data: created, error } = await supabaseAdmin.from("Equipment").insert(payload).select().single();

    if (error) {
      return fail(error.message || "Database unavailable. Cannot create equipment right now.", 503);
    }

    return ok({ equipment: created }, 201);
  } catch {
    return fail("Database unavailable. Cannot create equipment right now.", 503);
  }
}
