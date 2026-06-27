import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticated } from "@/lib/admin-api-auth";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";
import { upsertUserRole } from "@/lib/user-roles";

export async function POST(request: NextRequest) {
  const auth = await requireAuthenticated(request);
  if ("response" in auth) {
    return auth.response;
  }

  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  if (auth.role === "admin") {
    return NextResponse.json({ ok: true, role: "admin" });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { count, error } = await supabaseAdmin
    .from("user_roles")
    .select("user_id", { head: true, count: "exact" })
    .eq("role", "admin");

  if (error) {
    return NextResponse.json(
      { message: "Could not verify admin setup." },
      { status: 500 },
    );
  }

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { message: "Admin already configured. Ask an existing admin to assign your role." },
      { status: 403 },
    );
  }

  await upsertUserRole(auth.userId, "admin");

  return NextResponse.json({ ok: true, role: "admin" });
}
