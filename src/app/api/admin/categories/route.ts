import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-api-auth";
import { slugifyCategory } from "@/lib/categories";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

export async function POST(request: NextRequest) {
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

  const payload = (await request.json()) as { name?: string };
  const name = payload.name?.trim() ?? "";
  if (!name) {
    return NextResponse.json({ message: "Category name is required." }, { status: 400 });
  }

  const slug = slugifyCategory(name);
  const id = `c-${slug}`;

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("categories")
    .insert({ id, name, slug })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: "Could not create category." }, { status: 500 });
  }

  return NextResponse.json({
    category: {
      id: data.id,
      name: data.name,
      slug: data.slug,
    },
  });
}
