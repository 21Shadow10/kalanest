"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import { listProducts } from "@/lib/catalog-data";
import { formatInr } from "@/lib/currency";
import type { Order, Product } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { email: accountEmail, fullName: accountFullName } = useAuth();
  const { items, clearCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");

  const customerName = accountFullName || guestName;
  const email = accountEmail || guestEmail;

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

  const total = useMemo(
    () =>
      items.reduce((sum, item) => {
        const product = products.find((entry) => entry.id === item.productId);
        if (!product) return sum;
        return sum + product.priceInr * item.quantity;
      }, 0),
    [items, products],
  );

  async function onPlaceOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length === 0 || isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);

    const order: Order = {
      id: `o-${Date.now()}`,
      customerName,
      email,
      address,
      note,
      items,
      totalInr: total,
      status: "new",
      createdAt: new Date().toISOString(),
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(order),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          message?: string;
        };
        throw new Error(payload.message || "Could not place order.");
      }

      clearCart();
      router.push("/admin");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not place order right now.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black tracking-tight text-slate-900">Checkout</h1>

      {errorMessage ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
          {errorMessage}
        </p>
      ) : null}

      <form
        onSubmit={onPlaceOrder}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
      >
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="Full name"
          value={customerName}
          onChange={(event) => setGuestName(event.target.value)}
          disabled={Boolean(accountFullName)}
          required
        />
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setGuestEmail(event.target.value)}
          disabled={Boolean(accountEmail)}
          required
        />
        <textarea
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="Shipping address"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          required
        />
        <textarea
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="Note (optional)"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />

        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <p className="text-sm text-slate-500">Amount payable</p>
          <p className="text-2xl font-black text-slate-900">{formatInr(total)}</p>
        </div>

        <button
          type="submit"
          disabled={items.length === 0 || isSubmitting}
          className="w-full rounded-full bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isSubmitting ? "Saving order..." : "Confirm order"}
        </button>
      </form>
    </main>
  );
}
