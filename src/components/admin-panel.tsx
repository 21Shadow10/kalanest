"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { authHeaders } from "@/lib/client-api";
import { formatInr } from "@/lib/currency";
import type { AdminUser, Category, CustomerQuery, Order, Product, UserRole } from "@/lib/types";

type Tab = "products" | "categories" | "orders" | "queries" | "users";

type AdminBootstrapPayload = {
  products: Array<{
    id: string;
    name: string;
    description: string;
    details: string | null;
    image_url: string | null;
    category: string;
    price_inr: number;
    stock: number;
    accent: string;
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  orders: Array<{
    id: string;
    customer_name: string;
    email: string;
    address: string;
    note: string | null;
    items: unknown;
    total_inr: number;
    status: Order["status"];
    created_at: string;
  }>;
  queries: Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    created_at: string;
    resolved: boolean;
  }>;
};

function categoryId(name: string) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  return `c-${slug}`;
}

export function AdminPanel() {
  const { isConfigured, isAuthenticated, isLoading: isAuthLoading, role } = useAuth();
  const canManageAdminUsers = role === "admin";
  const canAccessAdmin = role === "admin" || role === "manager";

  const [tab, setTab] = useState<Tab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [queries, setQueries] = useState<CustomerQuery[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [details, setDetails] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [category, setCategory] = useState("General");
  const [priceInr, setPriceInr] = useState(0);
  const [stock, setStock] = useState(0);
  const [accent, setAccent] = useState("#111827");
  const [selectedCatalogCategory, setSelectedCatalogCategory] = useState("All");

  const [newCategoryName, setNewCategoryName] = useState("");

  const visibleTabs = useMemo<Tab[]>(
    () =>
      canManageAdminUsers
        ? ["products", "categories", "orders", "queries", "users"]
        : ["products", "categories", "orders", "queries"],
    [canManageAdminUsers],
  );

  const authorizedFetch = useCallback(async (input: string, init?: RequestInit) => {
    const tokenHeaders = await authHeaders();
    const isFormData = init?.body instanceof FormData;
    const headers = {
      ...tokenHeaders,
      ...(init?.headers ?? {}),
    } as Record<string, string>;

    if (!isFormData && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    return fetch(input, {
      ...init,
      headers,
      cache: "no-store",
    });
  }, []);

  function resetProductForm() {
    setEditingProductId(null);
    setName("");
    setDescription("");
    setDetails("");
    setImageUrl("");
    setImageFile(null);
    setCategory("General");
    setPriceInr(0);
    setStock(0);
    setAccent("#111827");
  }

  function fillProductForm(product: Product) {
    setEditingProductId(product.id);
    setName(product.name);
    setDescription(product.description);
    setDetails(product.details ?? "");
    setImageUrl(product.imageUrl ?? "");
    setImageFile(null);
    setCategory(product.category);
    setPriceInr(product.priceInr);
    setStock(product.stock);
    setAccent(product.accent);
  }

  const loadAdminData = useCallback(async () => {
    const response = await authorizedFetch("/api/admin/bootstrap", {
      method: "GET",
    });

    if (!response.ok) {
      throw new Error("Could not load admin data.");
    }

    const payload = (await response.json()) as AdminBootstrapPayload;

    return {
      products: payload.products.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        details: product.details ?? undefined,
        imageUrl: product.image_url ?? undefined,
        category: product.category,
        priceInr: product.price_inr,
        stock: product.stock,
        accent: product.accent,
      })),
      categories: payload.categories.map((item) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
      })),
      orders: payload.orders.map((order) => ({
        id: order.id,
        customerName: order.customer_name,
        email: order.email,
        address: order.address,
        note: order.note ?? undefined,
        items: Array.isArray(order.items) ? (order.items as Order["items"]) : [],
        totalInr: order.total_inr,
        status: order.status,
        createdAt: order.created_at,
      })),
      queries: payload.queries.map((query) => ({
        id: query.id,
        name: query.name,
        email: query.email,
        subject: query.subject,
        message: query.message,
        createdAt: query.created_at,
        resolved: query.resolved,
      })),
    };
  }, [authorizedFetch]);

  const loadUsers = useCallback(async () => {
    if (!canManageAdminUsers) return;

    setIsUsersLoading(true);
    try {
      const response = await authorizedFetch("/api/admin/users/roles", {
        method: "GET",
      });

      if (!response.ok) {
        throw new Error("Could not load users.");
      }

      const payload = (await response.json()) as { users: AdminUser[] };
      setUsers(payload.users);
    } catch {
      setErrorMessage("Could not load users.");
    } finally {
      setIsUsersLoading(false);
    }
  }, [authorizedFetch, canManageAdminUsers]);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      if (!canAccessAdmin || !isAuthenticated) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage("");

      try {
        const adminData = await loadAdminData();
        if (cancelled) return;

        setProducts(adminData.products);
        setCategories(adminData.categories);
        setOrders(adminData.orders);
        setQueries(adminData.queries);
      } catch {
        if (cancelled) return;
        setErrorMessage("Could not load admin data.");
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [canAccessAdmin, isAuthenticated, loadAdminData]);

  const activeTab: Tab = visibleTabs.includes(tab) ? tab : "products";

  const metrics = useMemo(() => {
    const openOrders = orders.filter((order) => order.status !== "delivered").length;
    const openQueries = queries.filter((query) => !query.resolved).length;
    return {
      totalProducts: products.length,
      totalCategories: categories.length,
      openOrders,
      openQueries,
    };
  }, [categories.length, orders, products.length, queries]);

  const categoryOptions = useMemo(() => {
    const fromProducts = products.map((product) => product.category.trim());
    const fromTable = categories.map((item) => item.name.trim());

    return Array.from(new Set([...fromProducts, ...fromTable]))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  }, [categories, products]);

  const categoryProductCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      const key = product.category.trim();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const activeCatalogCategory =
    selectedCatalogCategory === "All" || categoryOptions.includes(selectedCatalogCategory)
      ? selectedCatalogCategory
      : "All";

  const visibleProducts = useMemo(() => {
    if (activeCatalogCategory === "All") {
      return products;
    }

    return products.filter((product) => product.category === activeCatalogCategory);
  }, [activeCatalogCategory, products]);

  function startProductForCategory(categoryName: string) {
    setTab("products");
    setSelectedCatalogCategory(categoryName);
    setEditingProductId(null);
    setName("");
    setDescription("");
    setDetails("");
    setImageUrl("");
    setImageFile(null);
    setCategory(categoryName);
    setPriceInr(0);
    setStock(0);
    setAccent("#111827");
  }

  async function uploadProductImage() {
    if (!imageFile) {
      return;
    }

    setErrorMessage("");
    setIsUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("file", imageFile);

      const response = await authorizedFetch("/api/admin/products/upload-image", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Could not upload image.");
      }

      const payload = (await response.json()) as { url: string };
      setImageUrl(payload.url);
      setImageFile(null);
    } catch {
      setErrorMessage("Could not upload image.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  async function onSaveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const payload: Product = {
      id: editingProductId ?? `p-${name.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`,
      name,
      description,
      details: details.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      category: category.trim() || "General",
      priceInr,
      stock,
      accent,
    };

    try {
      const response = editingProductId
        ? await authorizedFetch(`/api/admin/products/${editingProductId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await authorizedFetch("/api/admin/products", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      if (!response.ok) {
        throw new Error("Could not save product.");
      }

      const result = (await response.json()) as { product: Product };
      const savedProduct = result.product;

      if (editingProductId) {
        setProducts((current) =>
          current.map((product) => (product.id === editingProductId ? savedProduct : product)),
        );
      } else {
        setProducts((current) => [savedProduct, ...current]);
      }

      const nextCategory = savedProduct.category.trim();
      if (nextCategory && !categories.some((item) => item.name === nextCategory)) {
        setCategories((current) => [
          ...current,
          {
            id: categoryId(nextCategory),
            name: nextCategory,
            slug: nextCategory.toLowerCase().replace(/\s+/g, "-"),
          },
        ]);
      }

      resetProductForm();
    } catch {
      setErrorMessage("Could not save product.");
    }
  }

  async function deleteProduct(productId: string) {
    setErrorMessage("");
    const previous = products;
    setProducts((current) => current.filter((item) => item.id !== productId));

    try {
      const response = await authorizedFetch(`/api/admin/products/${productId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Could not delete product.");
      }

      if (editingProductId === productId) {
        resetProductForm();
      }
    } catch {
      setProducts(previous);
      setErrorMessage("Could not delete product.");
    }
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const name = newCategoryName.trim();
    if (!name) return;

    try {
      const response = await authorizedFetch("/api/admin/categories", {
        method: "POST",
        body: JSON.stringify({ name }),
      });

      if (!response.ok) {
        throw new Error("Could not create category.");
      }

      const payload = (await response.json()) as { category: Category };
      setCategories((current) => {
        if (current.some((item) => item.id === payload.category.id)) return current;
        return [...current, payload.category].sort((a, b) => a.name.localeCompare(b.name));
      });
      setNewCategoryName("");
    } catch {
      setErrorMessage("Could not create category.");
    }
  }

  async function renameCategory(categoryIdValue: string, nextName: string) {
    setErrorMessage("");
    const existingCategory = categories.find((item) => item.id === categoryIdValue);
    const previousName = existingCategory?.name ?? "";

    try {
      const response = await authorizedFetch(`/api/admin/categories/${categoryIdValue}`, {
        method: "PATCH",
        body: JSON.stringify({ name: nextName }),
      });

      if (!response.ok) {
        throw new Error("Could not rename category.");
      }

      const payload = (await response.json()) as { category: Category };
      setCategories((current) =>
        current
          .map((item) => (item.id === categoryIdValue ? payload.category : item))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );

      setProducts((current) =>
        current.map((product) =>
          product.category === previousName
            ? { ...product, category: payload.category.name }
            : product,
        ),
      );
    } catch {
      setErrorMessage("Could not rename category.");
    }
  }

  async function removeCategory(categoryIdValue: string) {
    setErrorMessage("");
    const previous = categories;
    setCategories((current) => current.filter((item) => item.id !== categoryIdValue));

    try {
      const response = await authorizedFetch(`/api/admin/categories/${categoryIdValue}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Could not delete category.");
      }
    } catch {
      setCategories(previous);
      setErrorMessage("Could not delete category. Remove or move assigned products first.");
    }
  }

  async function updateOrderStatus(orderId: string, status: Order["status"]) {
    setErrorMessage("");
    const previous = orders;
    const next = orders.map((order) => (order.id === orderId ? { ...order, status } : order));
    setOrders(next);

    try {
      const response = await authorizedFetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error("Could not update order status.");
      }
    } catch {
      setOrders(previous);
      setErrorMessage("Could not update order status.");
    }
  }

  async function toggleQueryResolved(queryId: string) {
    setErrorMessage("");
    const target = queries.find((query) => query.id === queryId);
    if (!target) return;

    const nextResolved = !target.resolved;
    const previous = queries;
    const next = queries.map((query) =>
      query.id === queryId ? { ...query, resolved: nextResolved } : query,
    );
    setQueries(next);

    try {
      const response = await authorizedFetch(`/api/admin/queries/${queryId}`, {
        method: "PATCH",
        body: JSON.stringify({ resolved: nextResolved }),
      });

      if (!response.ok) {
        throw new Error("Could not update query status.");
      }
    } catch {
      setQueries(previous);
      setErrorMessage("Could not update query status.");
    }
  }

  async function assignRole(userId: string, nextRole: UserRole) {
    setErrorMessage("");
    const previous = users;
    setUsers((current) =>
      current.map((user) => (user.userId === userId ? { ...user, role: nextRole } : user)),
    );

    try {
      const response = await authorizedFetch("/api/admin/users/roles", {
        method: "PATCH",
        body: JSON.stringify({ userId, role: nextRole }),
      });

      if (!response.ok) {
        throw new Error("Could not assign role.");
      }
    } catch {
      setUsers(previous);
      setErrorMessage("Could not assign role.");
    }
  }

  if (!isConfigured) {
    return (
      <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
        Admin tools require Supabase configuration in .env.local.
      </p>
    );
  }

  if (isAuthLoading) {
    return (
      <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
        Checking account...
      </p>
    );
  }

  if (!isAuthenticated) {
    return (
      <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
        Sign in first. Only manager/admin roles can access this area.
      </p>
    );
  }

  if (!canAccessAdmin) {
    return (
      <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
        Your account does not have admin access. Ask an admin to assign manager/admin role.
      </p>
    );
  }

  return (
    <section className="space-y-6">
      {errorMessage ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
          {errorMessage}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-4">
        <MetricCard label="Products" value={metrics.totalProducts.toString()} />
        <MetricCard label="Categories" value={metrics.totalCategories.toString()} />
        <MetricCard label="Open orders" value={metrics.openOrders.toString()} />
        <MetricCard label="Open queries" value={metrics.openQueries.toString()} />
      </div>

      {isLoading ? (
        <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
          Loading admin data...
        </p>
      ) : null}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {visibleTabs.map((tabOption) => (
          <button
            key={tabOption}
            type="button"
            onClick={() => {
              setTab(tabOption);
              if (tabOption === "users") {
                void loadUsers();
              }
            }}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
              activeTab === tabOption
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {tabOption}
          </button>
        ))}
      </div>

      {activeTab === "products" ? (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1.8fr]">
          <form
            onSubmit={onSaveProduct}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {editingProductId ? "Edit product" : "Create product"}
            </h2>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Product name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
            <textarea
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Short description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
            />
            <textarea
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Detailed description"
              value={details}
              onChange={(event) => setDetails(event.target.value)}
            />
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              type="url"
              placeholder="Image URL"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
            />
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Or upload product image
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const nextFile = event.target.files?.[0] ?? null;
                    setImageFile(nextFile);
                  }}
                  className="text-sm text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    void uploadProductImage();
                  }}
                  disabled={!imageFile || isUploadingImage}
                  className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {isUploadingImage ? "Uploading..." : "Upload"}
                </button>
              </div>
              {imageUrl ? (
                <p className="mt-2 text-xs text-emerald-700">Image uploaded and linked.</p>
              ) : null}
            </div>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Category"
              list="category-options"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              required
            />
            <datalist id="category-options">
              {categoryOptions.map((categoryOption) => (
                <option key={categoryOption} value={categoryOption} />
              ))}
            </datalist>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Quick category shortcuts
              </p>
              <div className="flex flex-wrap gap-2">
                {categoryOptions.length === 0 ? (
                  <p className="text-xs text-slate-500">Create categories first.</p>
                ) : (
                  categoryOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setCategory(option)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        category === option
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {option}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                type="number"
                min={1}
                placeholder="Price (INR)"
                value={priceInr}
                onChange={(event) => setPriceInr(Number(event.target.value))}
                required
              />
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                type="number"
                min={0}
                placeholder="Stock"
                value={stock}
                onChange={(event) => setStock(Number(event.target.value))}
                required
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              Accent
              <input
                type="color"
                value={accent}
                onChange={(event) => setAccent(event.target.value)}
              />
            </label>

            <div className="flex gap-2">
              <button
                type="submit"
                className="w-full rounded-full bg-slate-900 px-4 py-2 font-semibold text-white transition hover:bg-slate-700"
              >
                {editingProductId ? "Update product" : "Save product"}
              </button>
              {editingProductId ? (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-bold text-slate-900">Catalog</h2>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCatalogCategory("All")}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  activeCatalogCategory === "All"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                All ({products.length})
              </button>
              {categoryOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSelectedCatalogCategory(option)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    activeCatalogCategory === option
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {option} ({categoryProductCounts.get(option) ?? 0})
                </button>
              ))}
            </div>
            <div className="space-y-2">
              {visibleProducts.map((product) => (
                <div key={product.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">{product.name}</p>
                    <p className="font-bold text-slate-900">{formatInr(product.priceInr)}</p>
                  </div>
                  <p className="text-slate-600">{product.category}</p>
                  <p className="text-slate-500">Stock: {product.stock}</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => fillProductForm(product)}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(product.id)}
                      className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {visibleProducts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  No products in this category yet.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "categories" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <form
            onSubmit={createCategory}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <h2 className="text-lg font-bold text-slate-900">Create category</h2>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Category name"
              value={newCategoryName}
              onChange={(event) => setNewCategoryName(event.target.value)}
              required
            />
            <button
              type="submit"
              className="w-full rounded-full bg-slate-900 px-4 py-2 font-semibold text-white transition hover:bg-slate-700"
            >
              Save category
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-bold text-slate-900">Categories</h2>
            {categories.length === 0 ? (
              <p className="text-sm text-slate-600">No categories yet.</p>
            ) : (
              categories.map((item) => (
                <CategoryRow
                  key={item.id}
                  category={item}
                  productCount={categoryProductCounts.get(item.name) ?? 0}
                  onRename={renameCategory}
                  onDelete={removeCategory}
                  onCreateProduct={startProductForCategory}
                />
              ))
            )}
          </div>
        </div>
      ) : null}

      {activeTab === "orders" ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-bold text-slate-900">Orders</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-600">No orders yet.</p>
          ) : (
            orders.map((order) => (
              <article key={order.id} className="space-y-2 rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{order.customerName}</p>
                  <p className="font-black text-slate-900">{formatInr(order.totalInr)}</p>
                </div>
                <p className="text-sm text-slate-600">{order.email}</p>
                <p className="text-sm text-slate-600">{order.address}</p>
                <p className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleString()}</p>

                <div className="flex flex-wrap gap-2">
                  {(["new", "paid", "shipped", "delivered"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => updateOrderStatus(order.id, status)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                        order.status === status
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      ) : null}

      {activeTab === "queries" ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-bold text-slate-900">Customer queries</h2>
          {queries.length === 0 ? (
            <p className="text-sm text-slate-600">No queries yet.</p>
          ) : (
            queries.map((query) => (
              <article key={query.id} className="space-y-2 rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{query.subject}</p>
                  <button
                    type="button"
                    onClick={() => toggleQueryResolved(query.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      query.resolved
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {query.resolved ? "Resolved" : "Pending"}
                  </button>
                </div>
                <p className="text-sm text-slate-600">
                  {query.name} ({query.email})
                </p>
                <p className="text-sm text-slate-700">{query.message}</p>
                <p className="text-xs text-slate-500">{new Date(query.createdAt).toLocaleString()}</p>
              </article>
            ))
          )}
        </div>
      ) : null}

      {activeTab === "users" && canManageAdminUsers ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-bold text-slate-900">User roles</h2>
          {isUsersLoading ? (
            <p className="text-sm text-slate-600">Loading users...</p>
          ) : users.length === 0 ? (
            <p className="text-sm text-slate-600">No users found.</p>
          ) : (
            users.map((user) => (
              <article key={user.userId} className="rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{user.fullName || user.email}</p>
                    <p className="text-sm text-slate-600">{user.email}</p>
                  </div>
                  <select
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={user.role}
                    onChange={(event) => assignRole(user.userId, event.target.value as UserRole)}
                  >
                    <option value="customer">customer</option>
                    <option value="manager">manager</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              </article>
            ))
          )}
        </div>
      ) : null}
    </section>
  );
}

function CategoryRow({
  category,
  productCount,
  onRename,
  onDelete,
  onCreateProduct,
}: {
  category: Category;
  productCount: number;
  onRename: (categoryIdValue: string, nextName: string) => Promise<void>;
  onDelete: (categoryIdValue: string) => Promise<void>;
  onCreateProduct: (categoryName: string) => void;
}) {
  const [name, setName] = useState(category.name);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim() || name.trim() === category.name) return;
        void onRename(category.id, name.trim());
      }}
      className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3"
    >
      <input
        className="min-w-52 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <p className="text-xs font-semibold text-slate-500">{productCount} products</p>
      <button
        type="button"
        onClick={() => onCreateProduct(category.name)}
        className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700"
      >
        Add product
      </button>
      <button
        type="submit"
        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
      >
        Rename
      </button>
      <button
        type="button"
        onClick={() => onDelete(category.id)}
        className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700"
      >
        Delete
      </button>
    </form>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="text-3xl font-black text-slate-900">{value}</p>
    </article>
  );
}
