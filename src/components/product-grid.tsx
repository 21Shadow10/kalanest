"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-provider";
import { listProducts } from "@/lib/catalog-data";
import { slugifyCategory } from "@/lib/categories";
import { formatInr } from "@/lib/currency";
import type { Product } from "@/lib/types";

export function ProductGrid({
  initialCategorySlug,
}: {
  initialCategorySlug?: string;
}) {
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      const nextProducts = await listProducts();
      if (!cancelled) {
        setProducts(nextProducts);
      }
    }

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const categorySet = new Set(products.map((product) => product.category.trim()));
    return ["All", ...Array.from(categorySet).filter(Boolean).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const selectedCategory = useMemo(() => {
    if (!initialCategorySlug) {
      return "All";
    }

    const selected = categories.find(
      (category) => category !== "All" && slugifyCategory(category) === initialCategorySlug,
    );

    return selected ?? "All";
  }, [categories, initialCategorySlug]);

  const visibleProducts = useMemo(() => {
    if (selectedCategory === "All") {
      return products;
    }

    return products.filter((product) => product.category === selectedCategory);
  }, [products, selectedCategory]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <Link
            key={category}
            href={category === "All" ? "/" : `/category/${slugifyCategory(category)}`}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wide transition ${
              selectedCategory === category
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {category}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleProducts.map((product) => (
        <article
          key={product.id}
          className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          {product.imageUrl ? (
            <div className="relative h-44 w-full overflow-hidden bg-slate-100">
              <Image
                src={product.imageUrl}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition duration-300 group-hover:scale-[1.02]"
              />
            </div>
          ) : null}
          <div className="h-2" style={{ background: product.accent }} />

          <div className="space-y-4 p-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {product.category}
              </p>
              <h3 className="text-lg font-bold text-slate-900">{product.name}</h3>
              <p className="text-sm leading-6 text-slate-600">{product.description}</p>
              {product.details ? (
                <p className="text-xs leading-5 text-slate-500">{product.details}</p>
              ) : null}
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xl font-black text-slate-900">
                  {formatInr(product.priceInr)}
                </p>
                <p className="text-xs text-slate-500">Stock: {product.stock}</p>
              </div>

              <button
                type="button"
                className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                onClick={() => addItem(product.id)}
                disabled={product.stock <= 0}
              >
                {product.stock > 0 ? "Add to cart" : "Out of stock"}
              </button>
            </div>
          </div>
        </article>
        ))}
      </div>

      {visibleProducts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2 text-sm text-slate-600">
          No products in this category yet.
        </p>
      ) : null}
    </section>
  );
}
