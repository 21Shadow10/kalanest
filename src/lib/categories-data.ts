import { initialProducts } from "@/lib/mock-data";
import { slugifyCategory } from "@/lib/categories";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";
import type { Category } from "@/lib/types";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
};

function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
  };
}

function fallbackCategories(): Category[] {
  const names = Array.from(
    new Set(initialProducts.map((product) => product.category.trim()).filter(Boolean)),
  );

  return names
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      id: `c-${slugifyCategory(name)}`,
      name,
      slug: slugifyCategory(name),
    }));
}

export async function listCategories(): Promise<Category[]> {
  if (!hasSupabaseConfig || !supabase) {
    return fallbackCategories();
  }

  const { data, error } = await supabase
    .from("categories")
    .select("id,name,slug")
    .order("name", { ascending: true });

  if (error || !data) {
    return fallbackCategories();
  }

  return (data as CategoryRow[]).map(toCategory);
}
