import "server-only";

import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import type { UserRole } from "@/lib/types";

const VALID_ROLES: UserRole[] = ["customer", "manager", "admin"];

export function isValidUserRole(role: string): role is UserRole {
  return VALID_ROLES.includes(role as UserRole);
}

export async function getUserRole(userId: string): Promise<UserRole> {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    return "customer";
  }

  const { data, error } = await adminClient
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data || !isValidUserRole(data.role)) {
    return "customer";
  }

  return data.role;
}

export async function upsertUserRole(userId: string, role: UserRole): Promise<void> {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    throw new Error("Supabase admin is not configured.");
  }

  const { error } = await adminClient.from("user_roles").upsert(
    {
      user_id: userId,
      role,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) {
    throw new Error("Could not assign role.");
  }
}
