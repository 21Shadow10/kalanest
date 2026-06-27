import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-api-auth";
import { slugifyCategory } from "@/lib/categories";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ categoryId: string }> },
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

  const payload = (await request.json()) as { name?: string };
  const name = payload.name?.trim() ?? "";
  if (!name) {
    return NextResponse.json({ message: "Category name is required." }, { status: 400 });
  }

  const params = await context.params;
  const slug = slugifyCategory(name);

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { data: existing, error: existingError } = await supabaseAdmin
    .from("categories")
    .select("name")
    .eq("id", params.categoryId)
    .single();

  if (existingError || !existing) {
    return NextResponse.json({ message: "Category not found." }, { status: 404 });
  }

  const { data, error } = await supabaseAdmin
    .from("categories")
    .update({ name, slug })
    .eq("id", params.categoryId)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: "Could not update category." }, { status: 500 });
  }

  if (existing.name !== name) {
    await supabaseAdmin.from("products").update({ category: name }).eq("category", existing.name);
  }

  return NextResponse.json({
    category: {
      id: data.id,
      name: data.name,
      slug: data.slug,
    },
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ categoryId: string }> },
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
  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { data: category, error: categoryError } = await supabaseAdmin
    .from("categories")
    .select("name")
    .eq("id", params.categoryId)
    .single();

  if (categoryError || !category) {
    return NextResponse.json({ message: "Category not found." }, { status: 404 });
  }

  const { count, error: productsError } = await supabaseAdmin
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("category", category.name);

  if (productsError) {
    return NextResponse.json({ message: "Could not validate category usage." }, { status: 500 });
  }

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { message: "Cannot delete category with assigned products." },
      { status: 400 },
    );
  }

  const { error } = await supabaseAdmin.from("categories").delete().eq("id", params.categoryId);
  if (error) {
    return NextResponse.json({ message: "Could not delete category." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
