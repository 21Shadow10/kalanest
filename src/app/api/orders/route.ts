import { NextRequest, NextResponse } from "next/server";
import { applyRateLimit } from "@/lib/rate-limit";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

type CreateOrderPayload = {
  id?: string;
  customerName?: string;
  email?: string;
  address?: string;
  note?: string;
  items?: unknown;
  totalInr?: number;
  status?: "new" | "paid" | "shipped" | "delivered";
  createdAt?: string;
};

export async function POST(request: NextRequest) {
  const limiter = applyRateLimit(request.headers, "orders", {
    windowMs: 60_000,
    maxRequests: 15,
  });

  if (!limiter.allowed) {
    return NextResponse.json(
      { message: "Too many order attempts. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limiter.retryAfterSeconds),
        },
      },
    );
  }

  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json(
      { message: "Order service is not configured." },
      { status: 500 },
    );
  }

  const payload = (await request.json()) as CreateOrderPayload;
  const id = payload.id?.trim() ?? "";
  const customerName = payload.customerName?.trim() ?? "";
  const email = payload.email?.trim() ?? "";
  const address = payload.address?.trim() ?? "";
  const note = payload.note?.trim() ?? "";
  const items = Array.isArray(payload.items) ? payload.items : [];
  const totalInr = typeof payload.totalInr === "number" ? payload.totalInr : -1;
  const status = payload.status ?? "new";
  const createdAt = payload.createdAt?.trim() ?? new Date().toISOString();

  if (!id || !customerName || !email || !address || items.length === 0 || totalInr < 0) {
    return NextResponse.json({ message: "Invalid order payload." }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Order service is not configured." },
      { status: 500 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .insert({
      id,
      customer_name: customerName,
      email,
      address,
      note: note || null,
      items,
      total_inr: totalInr,
      status,
      created_at: createdAt,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: "Could not create order." }, { status: 500 });
  }

  return NextResponse.json({
    order: {
      id: data.id,
      customerName: data.customer_name,
      email: data.email,
      address: data.address,
      note: data.note ?? undefined,
      items: Array.isArray(data.items) ? data.items : [],
      totalInr: data.total_inr,
      status: data.status,
      createdAt: data.created_at,
    },
  });
}
