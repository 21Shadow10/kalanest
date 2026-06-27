export type Product = {
  id: string;
  name: string;
  description: string;
  category: string;
  details?: string;
  imageUrl?: string;
  priceInr: number;
  stock: number;
  accent: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type UserRole = "customer" | "manager" | "admin";

export type AdminUser = {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
};

export type CartItem = {
  productId: string;
  quantity: number;
};

export type Order = {
  id: string;
  customerName: string;
  email: string;
  address: string;
  note?: string;
  items: CartItem[];
  totalInr: number;
  status: "new" | "paid" | "shipped" | "delivered";
  createdAt: string;
};

export type CustomerQuery = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  resolved: boolean;
};
