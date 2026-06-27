import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-api-auth";
import { slugifyCategory } from "@/lib/categories";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

type ProductPayload = {
  id: string;
  name: string;
  description: string;
  details?: string;
  imageUrl?: string;
  category: string;
  priceInr: number;
  stock: number;
  accent: string;
};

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

  const payload = (await request.json()) as ProductPayload;

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("products")
    .insert({
      id: payload.id,
      name: payload.name,
      description: payload.description,
      details: payload.details?.trim() || null,
      image_url: payload.imageUrl?.trim() || null,
      category: payload.category,
      price_inr: payload.priceInr,
      stock: payload.stock,
      accent: payload.accent,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: "Could not create product." }, { status: 500 });
  }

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
