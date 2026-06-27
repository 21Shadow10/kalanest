import {
  getOrders,
  getProducts,
  getQueries,
  saveOrders,
  saveProducts,
  saveQueries,
} from "@/lib/storage";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";
import type { CustomerQuery, Order, Product } from "@/lib/types";

const allowLocalFallback =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_ENABLE_LOCAL_FALLBACK === "true";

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

type OrderRow = {
  id: string;
  customer_name: string;
  email: string;
  address: string;
  note: string | null;
  items: unknown;
  total_inr: number;
  status: Order["status"];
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

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    details: row.details ?? undefined,
    imageUrl: row.image_url ?? undefined,
    category: row.category,
    priceInr: row.price_inr,
    stock: row.stock,
    accent: row.accent,
  };
}

function toProductRow(product: Product): ProductRow {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    details: product.details ?? null,
    image_url: product.imageUrl ?? null,
    category: product.category,
    price_inr: product.priceInr,
    stock: product.stock,
    accent: product.accent,
  };
}

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    customerName: row.customer_name,
    email: row.email,
    address: row.address,
    note: row.note ?? undefined,
    items: (Array.isArray(row.items) ? row.items : []) as Order["items"],
    totalInr: row.total_inr,
    status: row.status,
    createdAt: row.created_at,
  };
}

function toOrderRow(order: Order): OrderRow {
  return {
    id: order.id,
    customer_name: order.customerName,
    email: order.email,
    address: order.address,
    note: order.note ?? null,
    items: order.items,
    total_inr: order.totalInr,
    status: order.status,
    created_at: order.createdAt,
  };
}

function toQuery(row: QueryRow): CustomerQuery {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    createdAt: row.created_at,
    resolved: row.resolved,
  };
}

function toQueryRow(query: CustomerQuery): QueryRow {
  return {
    id: query.id,
    name: query.name,
    email: query.email,
    subject: query.subject,
    message: query.message,
    created_at: query.createdAt,
    resolved: query.resolved,
  };
}

export async function listProducts(): Promise<Product[]> {
  if (!hasSupabaseConfig || !supabase) {
    return allowLocalFallback ? getProducts() : [];
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.error("Failed to list products from Supabase", error);
    return allowLocalFallback ? getProducts() : [];
  }

  if (!data || data.length === 0) {
    return allowLocalFallback ? getProducts() : [];
  }

  return (data as ProductRow[]).map(toProduct);
}

export async function createProduct(product: Product): Promise<Product> {
  if (!hasSupabaseConfig || !supabase) {
    const nextProducts = [product, ...getProducts()];
    saveProducts(nextProducts);
    return product;
  }

  const { data, error } = await supabase
    .from("products")
    .insert(toProductRow(product))
    .select()
    .single();

  if (error || !data) {
    throw new Error("Could not create product.");
  }

  return toProduct(data as ProductRow);
}

export async function listOrders(): Promise<Order[]> {
  if (!hasSupabaseConfig || !supabase) {
    return allowLocalFallback ? getOrders() : [];
  }

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to list orders from Supabase", error);
    return allowLocalFallback ? getOrders() : [];
  }

  return (data as OrderRow[]).map(toOrder);
}

export async function createOrder(order: Order): Promise<Order> {
  if (!hasSupabaseConfig || !supabase) {
    const nextOrders = [order, ...getOrders()];
    saveOrders(nextOrders);
    return order;
  }

  const { data, error } = await supabase
    .from("orders")
    .insert(toOrderRow(order))
    .select()
    .single();

  if (error || !data) {
    throw new Error("Could not create order.");
  }

  return toOrder(data as OrderRow);
}

export async function setOrderStatus(
  orderId: string,
  status: Order["status"],
): Promise<void> {
  if (!hasSupabaseConfig || !supabase) {
    const nextOrders = getOrders().map((order) =>
      order.id === orderId ? { ...order, status } : order,
    );
    saveOrders(nextOrders);
    return;
  }

  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId);

  if (error) {
    throw new Error("Could not update order status.");
  }
}

export async function listQueries(): Promise<CustomerQuery[]> {
  if (!hasSupabaseConfig || !supabase) {
    return allowLocalFallback ? getQueries() : [];
  }

  const { data, error } = await supabase
    .from("customer_queries")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to list queries from Supabase", error);
    return allowLocalFallback ? getQueries() : [];
  }

  return (data as QueryRow[]).map(toQuery);
}

export async function createQuery(query: CustomerQuery): Promise<CustomerQuery> {
  if (!hasSupabaseConfig || !supabase) {
    const nextQueries = [query, ...getQueries()];
    saveQueries(nextQueries);
    return query;
  }

  const { data, error } = await supabase
    .from("customer_queries")
    .insert(toQueryRow(query))
    .select()
    .single();

  if (error || !data) {
    throw new Error("Could not create customer query.");
  }

  return toQuery(data as QueryRow);
}

export async function setQueryResolved(
  queryId: string,
  resolved: boolean,
): Promise<void> {
  if (!hasSupabaseConfig || !supabase) {
    const nextQueries = getQueries().map((query) =>
      query.id === queryId ? { ...query, resolved } : query,
    );
    saveQueries(nextQueries);
    return;
  }

  const { error } = await supabase
    .from("customer_queries")
    .update({ resolved })
    .eq("id", queryId);

  if (error) {
    throw new Error("Could not update query status.");
  }
}
