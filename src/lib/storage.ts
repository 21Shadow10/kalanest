import { initialProducts } from "@/lib/mock-data";
import type { CartItem, CustomerQuery, Order, Product } from "@/lib/types";

const PRODUCTS_KEY = "catalog_products_v1";
const CART_KEY = "catalog_cart_v1";
const ORDERS_KEY = "catalog_orders_v1";
const QUERIES_KEY = "catalog_queries_v1";

function isBrowser() {
  return typeof window !== "undefined";
}

function readJson<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;

  const value = window.localStorage.getItem(key);
  if (!value) return fallback;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getProducts(): Product[] {
  const products = readJson<Product[]>(PRODUCTS_KEY, []);
  if (products.length > 0) return products;

  writeJson(PRODUCTS_KEY, initialProducts);
  return initialProducts;
}

export function saveProducts(products: Product[]) {
  writeJson(PRODUCTS_KEY, products);
}

export function getCart(): CartItem[] {
  return readJson<CartItem[]>(CART_KEY, []);
}

export function saveCart(items: CartItem[]) {
  writeJson(CART_KEY, items);
}

export function getOrders(): Order[] {
  return readJson<Order[]>(ORDERS_KEY, []);
}

export function saveOrders(orders: Order[]) {
  writeJson(ORDERS_KEY, orders);
}

export function getQueries(): CustomerQuery[] {
  return readJson<CustomerQuery[]>(QUERIES_KEY, []);
}

export function saveQueries(queries: CustomerQuery[]) {
  writeJson(QUERIES_KEY, queries);
}
