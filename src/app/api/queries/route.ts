import { NextRequest, NextResponse } from "next/server";
import { applyRateLimit } from "@/lib/rate-limit";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

type CreateQueryPayload = {
  id?: string;
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  createdAt?: string;
};

export async function POST(request: NextRequest) {
  const limiter = applyRateLimit(request.headers, "queries", {
    windowMs: 60_000,
    maxRequests: 20,
  });

  if (!limiter.allowed) {
    return NextResponse.json(
      { message: "Too many submissions. Please try again shortly." },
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
      { message: "Support service is not configured." },
      { status: 500 },
    );
  }

  const payload = (await request.json()) as CreateQueryPayload;
  const id = payload.id?.trim() ?? "";
  const name = payload.name?.trim() ?? "";
  const email = payload.email?.trim() ?? "";
  const subject = payload.subject?.trim() ?? "";
  const message = payload.message?.trim() ?? "";
  const createdAt = payload.createdAt?.trim() ?? new Date().toISOString();

  if (!id || !name || !email || !subject || !message) {
    return NextResponse.json({ message: "Invalid query payload." }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Support service is not configured." },
      { status: 500 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("customer_queries")
    .insert({
      id,
      name,
      email,
      subject,
      message,
      resolved: false,
      created_at: createdAt,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: "Could not submit query." }, { status: 500 });
  }

  return NextResponse.json({
    query: {
      id: data.id,
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      createdAt: data.created_at,
      resolved: data.resolved,
    },
  });
}
