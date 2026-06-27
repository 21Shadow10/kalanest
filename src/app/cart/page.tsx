"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-provider";
import { listProducts } from "@/lib/catalog-data";
import { formatInr } from "@/lib/currency";
import type { Product } from "@/lib/types";

export default function CartPage() {
  const { items, removeItem, setQuantity } = useCart();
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

  const lines = useMemo(
    () =>
      items
        .map((item) => {
          const product = products.find((entry) => entry.id === item.productId);
          if (!product) return null;

          return {
            product,
            quantity: item.quantity,
            subtotal: product.priceInr * item.quantity,
          };
        })
        .filter((line): line is NonNullable<typeof line> => Boolean(line)),
    [items, products],
  );

  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black tracking-tight text-slate-900">Your cart</h1>

      {lines.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <p className="text-slate-700">Cart is empty. Add products to continue.</p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Continue shopping
          </Link>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.8fr_1fr]">
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            {lines.map((line) => (
              <article
                key={line.product.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
              >
                <div>
                  <p className="font-semibold text-slate-900">{line.product.name}</p>
                  <p className="text-sm text-slate-500">{formatInr(line.product.priceInr)}</p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1"
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(event) =>
                      setQuantity(line.product.id, Number(event.target.value))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(line.product.id)}
                    className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700"
                  >
                    Remove
                  </button>
                </div>

                <p className="text-sm font-bold text-slate-900">
                  {formatInr(line.subtotal)}
                </p>
              </article>
            ))}
          </section>

          <aside className="h-fit space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Total</p>
            <p className="text-3xl font-black text-slate-900">{formatInr(total)}</p>
            <Link
              href="/checkout"
              className="mt-3 block rounded-full bg-emerald-600 px-4 py-2 text-center text-sm font-semibold text-white"
            >
              Place order
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
