import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { getUserRole } from "@/lib/user-roles";

function getBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.toLowerCase().startsWith("bearer ")) {
    return "";
  }

  return authorization.slice(7).trim();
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

export async function GET(request: NextRequest) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const publicClient = getSupabasePublicServerClient();
  if (!publicClient) {
    return NextResponse.json(
      { message: "Supabase auth is not configured." },
      { status: 500 },
    );
  }

  const { data, error } = await publicClient.auth.getUser(token);
  if (error || !data.user) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const adminClient = getSupabaseAdminClient();
  if (adminClient) {
    await adminClient.from("user_profiles").upsert(
      {
        user_id: data.user.id,
        email: data.user.email ?? "",
        full_name: (data.user.user_metadata?.full_name as string | undefined) ?? null,
      },
      { onConflict: "user_id" },
    );

    await adminClient.from("user_roles").upsert(
      {
        user_id: data.user.id,
        role: "customer",
      },
      { onConflict: "user_id", ignoreDuplicates: true },
    );
  }

  const role = await getUserRole(data.user.id);

  return NextResponse.json({
    user: {
      id: data.user.id,
      email: data.user.email ?? "",
      fullName: data.user.user_metadata?.full_name ?? "",
      role,
    },
  });
}
