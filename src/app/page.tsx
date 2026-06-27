import Link from "next/link";
import { ProductGrid } from "@/components/product-grid";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-3xl border border-amber-200 bg-[#fffaf3] px-4 py-8 sm:px-10 sm:py-10">
        <div className="absolute -right-12 -top-10 h-44 w-44 rounded-full bg-amber-200/65 blur-2xl" />
        <div className="absolute -bottom-10 left-10 h-40 w-40 rounded-full bg-emerald-200/60 blur-2xl" />

        <div className="relative space-y-4">
          <p className="inline-block rounded-full bg-amber-900 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-50">
            Handcrafted Marketplace
          </p>
          <h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight text-amber-950 sm:text-5xl">
            Welcome to कलाNest by Devyani.
          </h1>
          <p className="max-w-2xl text-amber-900/80">
            Discover artisanal creations, build your basket, and place orders with
            ease. Crafted for warm storytelling, thoughtful browsing, and joyful
            gifting.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/cart"
              className="rounded-full bg-amber-900 px-4 py-2 text-sm font-semibold text-amber-50"
            >
              View your cart
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-900"
            >
              Account login
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-black tracking-tight text-amber-950">
          Featured Collections
        </h2>
        <ProductGrid />
      </section>
    </main>
  );
}
