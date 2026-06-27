import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-api-auth";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ queryId: string }> },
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
  const payload = (await request.json()) as { resolved?: boolean };

  if (typeof payload.resolved !== "boolean") {
    return NextResponse.json({ message: "Invalid resolved state." }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { error } = await supabaseAdmin
    .from("customer_queries")
    .update({ resolved: payload.resolved })
    .eq("id", params.queryId);

  if (error) {
    return NextResponse.json(
      { message: "Could not update query status." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
