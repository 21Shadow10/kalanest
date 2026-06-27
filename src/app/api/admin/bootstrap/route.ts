import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/admin-api-auth";
import { getSupabaseAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase-admin";

type ProductRow = {
  id: string;
  name: string;
  description: string;
  details: string | null;
  image_url: string | null;
  category: string;
  price_inr: number;
  stock: number;
  accent: string;
};

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
};

type OrderRow = {
  id: string;
  customer_name: string;
  email: string;
  address: string;
  note: string | null;
  items: unknown;
  total_inr: number;
  status: "new" | "paid" | "shipped" | "delivered";
  created_at: string;
};

type QueryRow = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
  resolved: boolean;
};

export async function GET(request: NextRequest) {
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

  const supabaseAdmin = getSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { message: "Supabase admin is not configured." },
      { status: 500 },
    );
  }

  const [productsResult, categoriesResult, ordersResult, queriesResult] = await Promise.all([
    supabaseAdmin.from("products").select("*").order("name", { ascending: true }),
    supabaseAdmin.from("categories").select("*").order("name", { ascending: true }),
    supabaseAdmin
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("customer_queries")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  if (
    productsResult.error ||
    categoriesResult.error ||
    ordersResult.error ||
    queriesResult.error
  ) {
    return NextResponse.json(
      { message: "Failed to load admin data." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    products: productsResult.data as ProductRow[],
    categories: categoriesResult.data as CategoryRow[],
    orders: ordersResult.data as OrderRow[],
    queries: queriesResult.data as QueryRow[],
  });
}
