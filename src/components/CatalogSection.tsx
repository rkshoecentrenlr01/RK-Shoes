"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Eye,
  SlidersHorizontal,
  Package,
  RefreshCw,
} from "lucide-react";
import {
  BrandName,
  CategoryName,
  Product,
  StockStatus,
} from "@/types/catalog";
import { formatMrp, ProductPagination } from "@/lib/products";
import { fetchProducts } from "@/services/productService";
import ProductQuickView from "./ProductQuickView";
import ProductImageCarousel from "./ProductImageCarousel";
import InlineProductOrder from "./InlineProductOrder";
import BrandLoader from "./BrandLoader";

const BRANDS: ("All" | BrandName)[] = [
  "All",
  "Walkaroo",
  "VKC",
  "Paragon",
  "Others",
];

const CATEGORIES: ("All" | CategoryName)[] = [
  "All",
  "Mens",
  "Womens",
  "EVA",
  "Shoes",
  "Hawai",
  "Boys",
  "Girls",
  "Kids",
];

const STATUS_BADGE: Record<
  StockStatus,
  { label: string; classes: string }
> = {
  AVAILABLE: {
    label: "Available",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  LOW_STOCK: {
    label: "Low Stock",
    classes: "bg-amber-50 text-amber-700 border-amber-200",
  },
  OUT_OF_STOCK: {
    label: "Out of Stock",
    classes: "bg-zinc-100 text-zinc-500 border-zinc-200",
  },
};

const PAGE_LIMIT = 15;

function getPaginationItems(
  current: number,
  total: number
): (number | "...")[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= Math.ceil(total / 2)) {
    if (current + 2 >= total - 1) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    return [current, current + 1, current + 2, "...", total];
  }
  const start = Math.min(current, total - 2);
  return [1, "...", start, start + 1, start + 2];
}

const CARD_BG_STYLE: React.CSSProperties = {
  backgroundColor: "#FFFFFF",
  backgroundImage: "url('/images/bg-card.svg')",
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
};

interface CatalogSectionProps {
  selectedBrand: "All" | BrandName;
  onBrandChange: (brand: "All" | BrandName) => void;
}

export default function CatalogSection({
  selectedBrand,
  onBrandChange,
}: CatalogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<"All" | CategoryName>(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<ProductPagination>({
    page: 1,
    limit: PAGE_LIMIT,
    totalCount: 0,
    totalPages: 1,
    availableCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );
  const [expandedMobileId, setExpandedMobileId] = useState<string | null>(null);
  const [colorImageSync, setColorImageSync] = useState<
    Record<string, { index: number; key: number }>
  >({});

  // Debounce search input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [selectedBrand, selectedCategory, debouncedQuery]);

  const loadCatalog = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const data = await fetchProducts({
        brand: selectedBrand,
        category: selectedCategory,
        q: debouncedQuery,
        page,
        limit: PAGE_LIMIT,
      });
      setProducts(data.products);
      setPagination(data.pagination);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to load catalog."
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedBrand, selectedCategory, debouncedQuery, page]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > pagination.totalPages) return;
    setPage(nextPage);
    const el = document.getElementById("catalog");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="catalog"
      className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-10 sm:py-14"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-red">
            <Package className="w-3.5 h-3.5" />
            Product Catalog
          </span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-brand-ink tracking-tight">
            Footwear Stock &amp; Availability
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            {isLoading ? (
              "Loading live catalog..."
            ) : (
              <>
                Showing{" "}
                <span className="font-semibold text-brand-ink">
                  {products.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-brand-ink">
                  {pagination.totalCount} items
                </span>{" "}
                ({pagination.availableCount} available for ordering).
              </>
            )}
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SKU (e.g. WLK-4102) or model..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-zinc-200 bg-white focus:outline-none focus:border-brand-red shadow-sm"
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3.5 sm:p-4 mb-6 sm:mb-8 space-y-3.5">
        {/* Brand Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 mr-1">
            Brand:
          </span>
          {BRANDS.map((brand) => {
            const active = selectedBrand === brand;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setDebouncedQuery("");
                  setPage(1);
                  onBrandChange(brand);
                }}
                className={`px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  active
                    ? "bg-brand-red text-white shadow-sm"
                    : "bg-white text-zinc-700 border border-zinc-200 hover:border-brand-red"
                }`}
              >
                {brand === "All" ? "All Brands" : brand}
              </button>
            );
          })}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 pt-3 border-t border-zinc-200/80 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-500 mr-1 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Category:
          </span>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-brand-ink text-white"
                    : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-100"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Branded RK Shoes Loading Animation */}
      {isLoading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white">
          <BrandLoader label="Loading live footwear stock..." />
        </div>
      ) : errorMsg ? (
        <div className="py-14 text-center rounded-2xl border border-red-200 bg-brand-red-light/40 px-4 space-y-3">
          <p className="font-bold text-brand-ink">
            Unable to load live catalog
          </p>
          <p className="text-xs text-zinc-600 max-w-md mx-auto">{errorMsg}</p>
          <button
            type="button"
            onClick={loadCatalog}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-red text-white text-xs font-bold hover:bg-brand-red-dark"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="py-14 text-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-4">
          <p className="font-bold text-brand-ink">No matching SKUs found</p>
          <p className="text-xs text-zinc-500 mt-1">
            Try clearing your search or switching brand/category filters.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
            {products.map((product) => {
              const badge = STATUS_BADGE[product.status];
              const isOut = product.status === "OUT_OF_STOCK";
              const isMobileExpanded = expandedMobileId === product.id;

              return (
                <div
                  key={product.id}
                  className={`group rounded-xl sm:rounded-2xl border bg-white overflow-hidden flex flex-col justify-between transition-all ${
                    isOut
                      ? "border-zinc-200 bg-zinc-50/60"
                      : "border-zinc-200 hover:border-red-200 hover:shadow-lg"
                  }`}
                >
                  {/* Top Row (Mobile) / Column (Desktop) */}
                  <div className="flex flex-row sm:flex-col flex-1 min-w-0">
                    {/* Image Area */}
                    <div
                      style={CARD_BG_STYLE}
                      className="relative p-2.5 sm:p-5 border-r sm:border-r-0 sm:border-b border-zinc-100 w-28 sm:w-full shrink-0 sm:aspect-[4/3] flex items-center justify-center overflow-hidden"
                    >
                      <ProductImageCarousel
                        images={product.images}
                        alt={product.name}
                        isMuted={isOut}
                        activeIndex={colorImageSync[product.id]?.index}
                        interactionKey={colorImageSync[product.id]?.key}
                        onImageClick={() => setQuickViewProduct(product)}
                      />

                      {/* Desktop Top Left Badges */}
                      <div className="hidden sm:flex absolute top-3 left-3 flex-col gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-brand-red text-white text-[10px] font-extrabold uppercase tracking-wider w-fit">
                          {product.brand}
                        </span>
                        {product.isFeatured && (
                          <span className="px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold uppercase tracking-wider w-fit shadow-sm">
                            Featured
                          </span>
                        )}
                        {product.isNewArrival && !product.isFeatured && (
                          <span className="px-2 py-0.5 rounded bg-brand-ink text-white text-[10px] font-bold uppercase tracking-wider w-fit">
                            New Lot
                          </span>
                        )}
                      </div>

                      {/* Mobile New Lot Badge */}
                      {product.isNewArrival && (
                        <span className="sm:hidden absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-brand-ink text-white text-[9px] font-bold uppercase tracking-wider">
                          New
                        </span>
                      )}

                      {/* Desktop Top Right Status */}
                      <span
                        className={`hidden sm:inline-block absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow-sm backdrop-blur-sm ${badge.classes}`}
                      >
                        {badge.label}
                      </span>

                      {/* Desktop Quick View Button */}
                      <button
                        type="button"
                        onClick={() => setQuickViewProduct(product)}
                        className="hidden sm:flex absolute bottom-3 right-3 p-2.5 rounded-full bg-white/95 border border-zinc-200 text-zinc-700 hover:text-brand-red hover:border-brand-red shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                        title="View Product Details"
                        aria-label={`Quick view ${product.name}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Details Area */}
                    <div className="p-3 sm:p-4 flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div className="space-y-1.5 sm:space-y-2">
                        {/* Mobile Top Meta + Status */}
                        <div className="flex sm:hidden items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="px-1.5 py-0.5 rounded bg-brand-red text-white text-[9px] font-extrabold uppercase tracking-wider shrink-0">
                              {product.brand}
                            </span>
                            <span className="text-[11px] font-semibold text-zinc-500 truncate">
                              {product.sku}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        {/* Desktop Top Meta */}
                        <div className="hidden sm:flex items-center justify-between text-[11px] font-semibold text-zinc-500">
                          <span>SKU: {product.sku}</span>
                          <span>{product.sizeRange}</span>
                        </div>

                        <h3 className="font-bold text-xs sm:text-sm text-brand-ink leading-snug line-clamp-1 sm:line-clamp-2">
                          {product.name}
                        </h3>

                        {product.mrp != null && Number(product.mrp) > 0 && (
                          <p className="text-[11px] sm:text-xs font-extrabold text-brand-red">
                            MRP &#8377;{formatMrp(product.mrp)}
                          </p>
                        )}

                        {/* Mobile Compact Meta Line */}
                        <p className="sm:hidden text-[11px] text-zinc-600">
                          Sizes:{" "}
                          <strong className="text-brand-ink">
                            {product.sizeRange}
                          </strong>
                        </p>
                      </div>

                      {/* Mobile Inline Expand Toggle */}
                      <div className="flex sm:hidden items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={isOut}
                          onClick={() =>
                            setExpandedMobileId(
                              isMobileExpanded ? null : product.id
                            )
                          }
                          className={`flex-1 py-2 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            isOut
                              ? "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                              : isMobileExpanded
                              ? "bg-brand-ink text-white"
                              : "bg-brand-red hover:bg-brand-red-dark text-white"
                          }`}
                        >
                          <span>
                            {isOut
                              ? "Out of Stock"
                              : isMobileExpanded
                              ? "Hide Sizes"
                              : "Select Sizes"}
                          </span>
                          {!isOut &&
                            (isMobileExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                            ))}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickViewProduct(product)}
                          className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:text-brand-red hover:border-brand-red shrink-0"
                          aria-label={`View details for ${product.name}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Inline Color × Size Matrix: Always visible on Desktop, Expandable Inline on Mobile */}
                  <div
                    className={`${
                      isMobileExpanded ? "block" : "hidden sm:block"
                    } px-3.5 sm:px-4 pb-4`}
                  >
                    <InlineProductOrder
                      product={product}
                      isOut={isOut}
                      onColorSelect={(colorIdx) =>
                        setColorImageSync((prev) => ({
                          ...prev,
                          [product.id]: {
                            index: colorIdx,
                            key: (prev[product.id]?.key || 0) + 1,
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Server-Side Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2 sm:gap-2.5 flex-wrap">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                aria-label="Previous page"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-zinc-200 bg-white inline-flex items-center justify-center text-brand-ink hover:border-brand-red hover:text-brand-red transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {getPaginationItems(pagination.page, pagination.totalPages).map(
                (item, idx) =>
                  item === "..." ? (
                    <span
                      key={`dots-${idx}`}
                      className="px-1 text-sm font-bold text-zinc-400 select-none"
                    >
                      &hellip;
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handlePageChange(item)}
                      aria-label={`Page ${item}`}
                      aria-current={
                        pagination.page === item ? "page" : undefined
                      }
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center transition-all ${
                        pagination.page === item
                          ? "bg-brand-red text-white shadow-sm"
                          : "border border-zinc-200 bg-white text-brand-ink hover:border-brand-red hover:text-brand-red"
                      }`}
                    >
                      {item}
                    </button>
                  )
              )}

              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => handlePageChange(page + 1)}
                aria-label="Next page"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-zinc-200 bg-white inline-flex items-center justify-center text-brand-ink hover:border-brand-red hover:text-brand-red transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Quick View Modal */}
      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </section>
  );
}
