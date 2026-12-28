"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Lock,
  LogOut,
  Package,
  ClipboardList,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  Phone,
  Mail,
  MapPin,
  Pencil,
  Trash2,
  FileText,
  Download,
  Megaphone,
  Eye,
  EyeOff,
  Star,
} from "lucide-react";
import {
  BrandName,
  MonthlyOrderReport,
  Order,
  OrderStatus,
  Product,
  StockStatus,
} from "@/types/catalog";
import { fetchProducts } from "@/services/productService";
import { formatMrp } from "@/lib/products";
import {
  deleteProduct,
  fetchAdminOrders,
  updateAdminOrderStatus,
  updateProduct,
} from "@/services/adminService";
import AdminProductUpload from "@/components/AdminProductUpload";
import AdminEditProductModal from "@/components/AdminEditProductModal";
import AdminSiteSettings from "@/components/AdminSiteSettings";
import BrandLoader from "@/components/BrandLoader";

const STOCK_OPTIONS: { value: StockStatus; label: string }[] = [
  { value: "AVAILABLE", label: "Available" },
  { value: "LOW_STOCK", label: "Low Stock" },
  { value: "OUT_OF_STOCK", label: "Out of Stock" },
];

const ORDER_STATUS_STYLES: Record<
  OrderStatus,
  { label: string; classes: string; icon: React.ElementType }
> = {
  PENDING: {
    label: "Pending",
    classes: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },
  PACKED: {
    label: "Packed",
    classes: "bg-blue-50 text-blue-700 border-blue-200",
    icon: CheckCircle2,
  },
  DISPATCHED: {
    label: "Dispatched",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: Truck,
  },
};

export default function AdminPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [latestReport, setLatestReport] = useState<MonthlyOrderReport | null>(
    null
  );
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [adminError, setAdminError] = useState("");

  const [isAuthed, setIsAuthed] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<"stock" | "orders" | "site">("stock");
  const [searchQuery, setSearchQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState<"All" | BrandName>("All");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => {
        if (active) setIsAuthed(res.ok);
      })
      .catch(() => {
        if (active) setIsAuthed(false);
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: username, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLoginError(data.error || "Invalid email or password.");
        return;
      }
      setIsAuthed(true);
      setPassword("");
    } catch {
      setLoginError("Unable to sign in. Please try again.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setIsAuthed(false);
    setUsername("");
    setPassword("");
  };

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setAdminError("");
    try {
      const first = await fetchProducts({ page: 1, limit: 100 });
      let all = [...first.products];
      for (let p = 2; p <= first.pagination.totalPages; p++) {
        const next = await fetchProducts({ page: p, limit: 100 });
        all = all.concat(next.products);
      }
      setProducts(all);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Failed to load products."
      );
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const data = await fetchAdminOrders();
      setOrders(data.orders);
      setLatestReport(data.latestReport);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Failed to load orders."
      );
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthed) {
      loadProducts();
      loadOrders();
    }
  }, [isAuthed, loadProducts, loadOrders]);

  const handleOrderStatusChange = async (
    orderId: string,
    status: OrderStatus
  ) => {
    setAdminError("");
    try {
      await updateAdminOrderStatus(orderId, status);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Failed to update order status."
      );
    }
  };

  const handleStatusChange = async (productId: string, status: StockStatus) => {
    setAdminError("");
    try {
      const updated = await updateProduct(productId, { status });
      setProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Failed to update status."
      );
    }
  };

  const featuredCount = useMemo(
    () => products.filter((p) => p.isFeatured).length,
    [products]
  );

  const handleToggleFeatured = async (product: Product) => {
    setAdminError("");
    const nextValue = !product.isFeatured;
    if (nextValue && featuredCount >= 15) {
      setAdminError(
        "Maximum of 15 products can be featured. Un-feature an existing item first."
      );
      return;
    }
    try {
      const updated = await updateProduct(product.id, { isFeatured: nextValue });
      setProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Failed to update featured status."
      );
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Delete "${product.name}" (${product.sku}) from Neon database?`
    );
    if (!confirmed) return;
    setAdminError("");
    try {
      await deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Failed to delete product."
      );
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (brandFilter !== "All" && p.brand !== brandFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, brandFilter, searchQuery]);

  const counts = useMemo(() => {
    return {
      available: products.filter((p) => p.status === "AVAILABLE").length,
      low: products.filter((p) => p.status === "LOW_STOCK").length,
      out: products.filter((p) => p.status === "OUT_OF_STOCK").length,
      pendingOrders: orders.filter((o) => o.status === "PENDING").length,
    };
  }, [products, orders]);

  if (checkingAuth) {
    return <BrandLoader label="Checking admin session..." fullScreen />;
  }

  if (!isAuthed) {
    return (
      <div className="min-h-[75vh] bg-zinc-50 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-lg p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-brand-red-light text-brand-red flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-brand-ink">
              Admin Portal Login
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500">
              Manage live stock availability and view partner carton orders.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin@rkfootwear.in"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-11 py-2.5 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-brand-ink hover:bg-zinc-100 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="text-xs font-semibold text-brand-red bg-brand-red-light px-3 py-2 rounded-lg">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 rounded-xl bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-colors"
            >
              {isLoggingIn ? "Signing In..." : "Sign In to Admin Desk"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-50 min-h-[80vh] py-6 sm:py-10">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Admin Top Header */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-brand-red">
              Internal Godown Control
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-brand-ink">
              Admin Stock &amp; Orders Desk
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <a
              href="/api/admin/products/export"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Excel Backup
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-xl border border-zinc-200">
            <p className="text-xs font-semibold text-zinc-500">Available SKUs</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {counts.available}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-zinc-200">
            <p className="text-xs font-semibold text-zinc-500">Low Stock</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {counts.low}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-zinc-200">
            <p className="text-xs font-semibold text-zinc-500">
              Out of Stock
            </p>
            <p className="text-2xl font-extrabold text-zinc-500 mt-1">
              {counts.out}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-zinc-200">
            <p className="text-xs font-semibold text-zinc-500">
              Pending Orders
            </p>
            <p className="text-2xl font-extrabold text-brand-red mt-1">
              {counts.pendingOrders}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-zinc-200">
          <button
            type="button"
            onClick={() => setActiveTab("stock")}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
              activeTab === "stock"
                ? "border-brand-red text-brand-red"
                : "border-transparent text-zinc-600 hover:text-brand-ink"
            }`}
          >
            <Package className="w-4 h-4" />
            Stock Availability ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
              activeTab === "orders"
                ? "border-brand-red text-brand-red"
                : "border-transparent text-zinc-600 hover:text-brand-ink"
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            Customer Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("site")}
            className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "site"
                ? "border-brand-red text-brand-red"
                : "border-transparent text-zinc-600 hover:text-brand-ink"
            }`}
          >
            <Megaphone className="w-4 h-4" />
            Site &amp; Banners
          </button>
        </div>

        {/* Tab 1: Stock Availability & Product Upload */}
        {activeTab === "stock" && (
          <div className="space-y-6">
            <AdminProductUpload onProductChanged={loadProducts} />

            {adminError && (
              <div className="p-3 rounded-xl bg-brand-red-light border border-red-200 text-brand-red text-xs font-semibold">
                {adminError}
              </div>
            )}

            {/* Search & Brand Filter */}
            <div className="bg-white p-4 rounded-2xl border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by SKU or model..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-amber-50 text-amber-700 border border-amber-200 mr-1">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  Featured: {featuredCount}/15
                </span>
                {(["All", "Walkaroo", "VKC", "Paragon", "Others"] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBrandFilter(b)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      brandFilter === b
                        ? "bg-brand-red text-white"
                        : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            {/* Responsive Product Status List */}
            <div className="space-y-3">
              {loadingProducts && products.length === 0 ? (
                <div className="bg-white rounded-2xl border border-zinc-200">
                  <BrandLoader label="Loading all products from database..." />
                </div>
              ) : filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white p-4 rounded-2xl border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={product.images[0] || "/images/prod-sandal.jpg"}
                      alt={product.name}
                      className="w-14 h-14 rounded-xl object-contain bg-zinc-50 border border-zinc-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-red text-white">
                          {product.brand}
                        </span>
                        {product.isFeatured && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                            <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                            Featured
                          </span>
                        )}
                        <span className="text-xs font-bold text-zinc-500">
                          {product.sku}
                        </span>
                        <span className="text-xs text-zinc-400">
                          • {product.sizeRange}
                        </span>
                        {product.mrp != null && Number(product.mrp) > 0 && (
                          <span className="text-xs font-extrabold text-brand-red">
                            • MRP &#8377;{formatMrp(product.mrp)}
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-sm text-brand-ink truncate mt-1">
                        {product.name}
                      </h3>
                    </div>
                  </div>

                  {/* 3-State Status Switcher + Delete */}
                  <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 rounded-xl flex-1 md:flex-initial">
                      {STOCK_OPTIONS.map((opt) => {
                        const active = product.status === opt.value;
                        let activeClass = "bg-brand-ink text-white";
                        if (active && opt.value === "AVAILABLE") {
                          activeClass = "bg-emerald-600 text-white";
                        } else if (active && opt.value === "LOW_STOCK") {
                          activeClass = "bg-amber-500 text-white";
                        } else if (active && opt.value === "OUT_OF_STOCK") {
                          activeClass = "bg-zinc-700 text-white";
                        }

                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              handleStatusChange(product.id, opt.value)
                            }
                            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                              active
                                ? `${activeClass} shadow-sm`
                                : "text-zinc-600 hover:bg-white"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleFeatured(product)}
                      className={`p-2.5 rounded-xl border transition-colors shrink-0 ${
                        product.isFeatured
                          ? "border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100"
                          : "border-zinc-200 text-zinc-400 hover:text-amber-600 hover:border-amber-300 hover:bg-amber-50/50"
                      }`}
                      title={
                        product.isFeatured
                          ? `Remove ${product.sku} from Featured (${featuredCount}/15)`
                          : `Mark ${product.sku} as Featured (${featuredCount}/15)`
                      }
                      aria-label={
                        product.isFeatured
                          ? `Unfeature ${product.name}`
                          : `Feature ${product.name}`
                      }
                    >
                      <Star
                        className={`w-4 h-4 ${
                          product.isFeatured ? "fill-amber-500 text-amber-500" : ""
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingProduct(product)}
                      className="p-2.5 rounded-xl border border-zinc-200 text-zinc-500 hover:text-brand-ink hover:border-zinc-300 hover:bg-zinc-100 transition-colors shrink-0"
                      title={`Edit ${product.sku}`}
                      aria-label={`Edit ${product.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(product)}
                      className="p-2.5 rounded-xl border border-zinc-200 text-zinc-400 hover:text-brand-red hover:border-red-200 hover:bg-brand-red-light/50 transition-colors shrink-0"
                      title={`Delete ${product.sku}`}
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Customer Orders */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            {/* Previous Month Archive PDF Banner */}
            {latestReport && (
              <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-brand-red-light text-brand-red flex items-center justify-center shrink-0 border border-red-100">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-red">
                      Previous Month&apos;s Archive PDF
                    </span>
                    <h3 className="text-sm sm:text-base font-extrabold text-brand-ink truncate">
                      {latestReport.label} — Orders Report
                    </h3>
                    <p className="text-xs text-zinc-500">
                      <strong>{latestReport.orderCount}</strong> order
                      {latestReport.orderCount === 1 ? "" : "s"} &bull;{" "}
                      <strong>{latestReport.totalPairs}</strong> total pairs
                      (permanently archived in Neon DB)
                    </p>
                  </div>
                </div>

                <a
                  href={`/api/admin/orders/reports/${encodeURIComponent(
                    latestReport.reportMonth
                  )}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white text-xs font-bold shadow-sm transition-colors shrink-0"
                >
                  <Download className="w-4 h-4" />
                  Download {latestReport.label} PDF
                </a>
              </div>
            )}

            {loadingOrders && orders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-zinc-200">
                <BrandLoader label="Loading current month's orders..." />
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-white p-12 rounded-2xl border border-zinc-200 text-center text-sm text-zinc-500">
                No customer orders placed in the current month yet.
              </div>
            ) : (
              orders.map((order) => {
                const statusInfo = ORDER_STATUS_STYLES[order.status];
                const StatusIcon = statusInfo.icon;

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-extrabold text-base text-brand-ink">
                            #{order.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusInfo.classes}`}
                          >
                            <StatusIcon className="w-3.5 h-3.5" />
                            {statusInfo.label}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-brand-ink mt-1">
                          {order.shopName}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 mt-1">
                          {order.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-brand-red" />
                              {order.email}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-brand-red" />
                            {order.phone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-brand-red" />
                            {order.city}
                          </span>
                          <span>
                            {new Date(order.createdAt).toLocaleString("en-IN", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>
                        {order.notes && (
                          <p className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 text-xs font-semibold text-brand-ink">
                            <Truck className="w-3.5 h-3.5 text-brand-red shrink-0" />
                            <span>{order.notes}</span>
                          </p>
                        )}
                      </div>

                      {/* Order Status Update */}
                      <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-xl w-full sm:w-auto shrink-0">
                        {(["PENDING", "PACKED", "DISPATCHED"] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                handleOrderStatusChange(order.id, st)
                              }
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                                order.status === st
                                  ? "bg-brand-ink text-white shadow-sm"
                                  : "text-zinc-600 hover:bg-white"
                              }`}
                            >
                              {st.charAt(0) + st.slice(1).toLowerCase()}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {/* Items List */}
                    <div className="space-y-2">
                      {order.items.map((item, idx) => {
                        const sizesText = Object.entries(
                          item.sizeQuantities || {}
                        )
                          .filter(([, q]) => q > 0)
                          .map(([sz, q]) => `${sz}: ${q}`)
                          .join(" • ");

                        return (
                          <div
                            key={`${order.id}-${item.sku}-${idx}`}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs bg-zinc-50 px-3 py-2.5 rounded-xl"
                          >
                            <div>
                              <span className="font-bold text-brand-red">
                                {item.sku}
                              </span>{" "}
                              <span className="font-semibold text-brand-ink">
                                — {item.name}
                              </span>{" "}
                              <span className="text-zinc-500">
                                ({item.selectedColor})
                              </span>
                              {sizesText && (
                                <p className="text-[11px] text-zinc-600 mt-0.5">
                                  {sizesText}
                                </p>
                              )}
                            </div>
                            <div className="font-bold text-brand-ink shrink-0">
                              {item.totalPairs} pairs
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs sm:text-sm font-bold text-brand-ink">
                      <span>Order Total</span>
                      <span>{order.totalPairs} Pairs</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 3: Site Announcement & Celebration Posters */}
        {activeTab === "site" && <AdminSiteSettings />}
      </div>

      {editingProduct && (
        <AdminEditProductModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={(updated) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            );
          }}
        />
      )}
    </div>
  );
}
