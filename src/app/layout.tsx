import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth-provider";
import { Manrope, Space_Grotesk } from "next/font/google";
import { CartProvider } from "@/components/cart-provider";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "कलाNest by Devyani",
  description: "Artful handmade catalogue with cart, checkout, support, and admin tools",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--surface)] text-slate-900">
        <AuthProvider>
          <CartProvider>
            <div className="flex min-h-full flex-col">
              <SiteHeader />
              {children}
            </div>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
