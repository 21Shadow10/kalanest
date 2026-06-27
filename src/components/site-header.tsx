"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";

const links = [
  { href: "/", label: "Shop" },
  { href: "/cart", label: "Cart" },
  { href: "/contact", label: "Support" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { totalCount } = useCart();
  const { isAuthenticated, email, fullName, role, signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const navLinks = useMemo(
    () =>
      role === "admin" || role === "manager"
        ? [...links, { href: "/admin", label: "Admin" }]
        : links,
    [role],
  );

  async function onSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-amber-200/80 bg-[#fff9f1]/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-3">
          <Image
            src="/Logo.jpeg"
            alt="कलाNest by Devyani"
            width={44}
            height={44}
            className="h-11 w-11 rounded-full border border-amber-200 object-cover"
            priority
          />
            <div className="min-w-0 leading-tight">
            <p className="truncate text-lg font-black tracking-tight text-amber-900">कलाNest</p>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-700/90">
              by Devyani
            </p>
            </div>
          </Link>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={isSigningOut}
              className="shrink-0 rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-200 disabled:cursor-not-allowed"
              title={fullName || email}
            >
              {isSigningOut ? "Signing out..." : "Sign out"}
            </button>
          ) : (
            <Link
              href="/login"
              className="shrink-0 rounded-full bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              Login
            </Link>
          )}
        </div>

        <nav className="flex items-center gap-2 overflow-x-auto pb-1 sm:gap-3">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            const isCart = link.href === "/cart";

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold transition sm:px-4 ${
                  active
                    ? "bg-amber-900 text-amber-50"
                    : "bg-amber-100 text-amber-900 hover:bg-amber-200"
                }`}
              >
                {link.label}
                {isCart ? ` (${totalCount})` : ""}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
