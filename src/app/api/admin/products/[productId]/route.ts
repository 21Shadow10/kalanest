import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-api-auth";
import { slugifyCategory } from "@/lib/categories";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

type ProductPayload = {
  name?: string;
  description?: string;
  details?: string;
  imageUrl?: string;
  category?: string;
  priceInr?: number;
  stock?: number;
  accent?: string;
};

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> },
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
  const payload = (await request.json()) as ProductPayload;

  const updates: Record<string, unknown> = {};
  if (typeof payload.name === "string") updates.name = payload.name.trim();
  if (typeof payload.description === "string") {
    updates.description = payload.description.trim();
  }
  if (typeof payload.details === "string") {
    updates.details = payload.details.trim() || null;
  }
  if (typeof payload.imageUrl === "string") {
    updates.image_url = payload.imageUrl.trim() || null;
  }
  if (typeof payload.category === "string") updates.category = payload.category.trim();
  if (typeof payload.priceInr === "number") updates.price_inr = payload.priceInr;
  if (typeof payload.stock === "number") updates.stock = payload.stock;
  if (typeof payload.accent === "string") updates.accent = payload.accent;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ message: "No updates provided." }, { status: 400 });
  }

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("products")
    .update(updates)
    .eq("id", params.productId)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: "Could not update product." }, { status: 500 });
  }

  if (typeof payload.category === "string") {
    const categoryName = payload.category.trim();
    const categorySlug = slugifyCategory(categoryName);

    if (categoryName && categorySlug) {
      await supabaseAdmin.from("categories").upsert(
        {
          id: `c-${categorySlug}`,
          name: categoryName,
          slug: categorySlug,
        },
        { onConflict: "id" },
      );
    }
  }

  return NextResponse.json({
    product: {
      id: data.id,
      name: data.name,
      description: data.description,
      details: data.details ?? undefined,
      imageUrl: data.image_url ?? undefined,
      category: data.category,
      priceInr: data.price_inr,
      stock: data.stock,
      accent: data.accent,
    },
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> },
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

  const { error } = await supabaseAdmin.from("products").delete().eq("id", params.productId);

  if (error) {
    return NextResponse.json({ message: "Could not delete product." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
