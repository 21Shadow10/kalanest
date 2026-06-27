import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getUserRole } from "@/lib/user-roles";
import type { UserRole } from "@/lib/types";

function getBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.toLowerCase().startsWith("bearer ")) {
    return "";
  }

  return authorization.slice(7).trim();
}

export function unauthorized() {
  return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
}

function getSupabasePublicServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function requireRole(
  request: NextRequest,
  allowedRoles: UserRole[],
): Promise<{ userId: string; role: UserRole } | { response: NextResponse }> {
  const token = getBearerToken(request);
  if (!token) {
    return { response: unauthorized() };
  }

  const publicClient = getSupabasePublicServerClient();
  if (!publicClient) {
    return {
      response: NextResponse.json(
        { message: "Supabase auth is not configured." },
        { status: 500 },
      ),
    };
  }

  const { data, error } = await publicClient.auth.getUser(token);
  if (error || !data.user) {
    return { response: unauthorized() };
  }

  const role = await getUserRole(data.user.id);
  if (!allowedRoles.includes(role)) {
    return { response: unauthorized() };
  }

  return { userId: data.user.id, role };
}

export async function requireAuthenticated(
  request: NextRequest,
): Promise<
  | {
      userId: string;
      email: string;
      fullName: string;
      role: UserRole;
    }
  | { response: NextResponse }
> {
  const token = getBearerToken(request);
  if (!token) {
    return { response: unauthorized() };
  }

  const publicClient = getSupabasePublicServerClient();
  if (!publicClient) {
    return {
      response: NextResponse.json(
        { message: "Supabase auth is not configured." },
        { status: 500 },
      ),
    };
  }

  const { data, error } = await publicClient.auth.getUser(token);
  if (error || !data.user) {
    return { response: unauthorized() };
  }

  const role = await getUserRole(data.user.id);
  return {
    userId: data.user.id,
    email: data.user.email ?? "",
    fullName: (data.user.user_metadata?.full_name as string | undefined) ?? "",
    role,
  };
}
