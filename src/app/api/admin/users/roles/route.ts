import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-api-auth";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";
import { isValidUserRole, upsertUserRole } from "@/lib/user-roles";
import type { AdminUser, UserRole } from "@/lib/types";

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("response" in auth) {
    return auth.response;
  }

  if (!hasSupabaseAdminConfig()) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { data: usersData, error: usersError } = await supabaseAdmin.auth.admin.listUsers();
  const { data: rolesData, error: rolesError } = await supabaseAdmin
    .from("user_roles")
    .select("user_id,role");

  if (usersError || rolesError) {
    return NextResponse.json({ message: "Could not load users." }, { status: 500 });
  }

  const roleMap = new Map<string, UserRole>();
  for (const row of rolesData ?? []) {
    if (row.user_id && typeof row.role === "string" && isValidUserRole(row.role)) {
      roleMap.set(row.user_id, row.role);
    }
  }

  const users: AdminUser[] = (usersData?.users ?? []).map((user) => ({
    userId: user.id,
    email: user.email ?? "",
    fullName: (user.user_metadata?.full_name as string | undefined) ?? "",
    role: roleMap.get(user.id) ?? "customer",
  }));

  users.sort((a, b) => a.email.localeCompare(b.email));

  return NextResponse.json({ users });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("response" in auth) {
    return auth.response;
  }

  const payload = (await request.json()) as { userId?: string; role?: string };
  const userId = payload.userId?.trim() ?? "";
  const role = payload.role?.trim() ?? "";

  if (!userId || !isValidUserRole(role)) {
    return NextResponse.json({ message: "Invalid role assignment." }, { status: 400 });
  }

  await upsertUserRole(userId, role);

  return NextResponse.json({ ok: true });
}
