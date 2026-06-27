import type { Product } from "@/lib/types";

export const initialProducts: Product[] = [
  {
    id: "p-aurora-lamp",
    name: "Aurora Desk Lamp",
    description: "Warm, dimmable desk light with clean aluminum finish.",
    details: "Dimmable LED, 3 color temperatures, USB-C power.",
    imageUrl:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
    category: "Home",
    priceInr: 2399,
    stock: 14,
    accent: "#F97316",
  },
  {
    id: "p-canvas-tote",
    name: "Northline Canvas Tote",
    description: "Heavy cotton tote for daily essentials and short travel.",
    details: "18L capacity, reinforced straps, inner zip pocket.",
    imageUrl:
      "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=1200&q=80",
    category: "Lifestyle",
    priceInr: 899,
    stock: 32,
    accent: "#0EA5E9",
  },
  {
    id: "p-wave-speaker",
    name: "Wave Mini Speaker",
    description: "Compact Bluetooth speaker with 12-hour battery backup.",
    details: "Bluetooth 5.3, IPX5 splash resistance, 12-hour playback.",
    imageUrl:
      "https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=1200&q=80",
    category: "Electronics",
    priceInr: 3299,
    stock: 10,
    accent: "#14B8A6",
  },
  {
    id: "p-grind-pro",
    name: "Grind Pro Coffee Mill",
    description: "Precision hand grinder for espresso and pour-over.",
    details: "38mm steel burrs, 24 grind settings, portable body.",
    imageUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
    category: "Kitchen",
    priceInr: 1899,
    stock: 20,
    accent: "#A855F7",
  },
];
