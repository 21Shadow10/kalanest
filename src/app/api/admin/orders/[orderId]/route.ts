import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-api-auth";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";
import type { Order } from "@/lib/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ orderId: string }> },
) {
  const auth = await requireRole(request, ["admin", "manager"]);
  if ("response" in auth) {
    return auth.response;
  }

  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const params = await context.params;
  const payload = (await request.json()) as { status?: Order["status"] };
  const status = payload.status;

  if (!status || !["new", "paid", "shipped", "delivered"].includes(status)) {
    return NextResponse.json({ message: "Invalid status." }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { error } = await supabaseAdmin
    .from("orders")
    .update({ status })
    .eq("id", params.orderId);

  if (error) {
    return NextResponse.json(
      { message: "Could not update order status." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
