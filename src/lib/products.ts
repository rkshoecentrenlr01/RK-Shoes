import { BrandName, CategoryName, Product, StockStatus } from "@/types/catalog";

export interface ProductRow {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  tags?: string[] | null;
  mrp: number | string | null;
  pack_size: number;
  size_range: string;
  colors: string[];
  stock_matrix?: Record<string, Record<string, boolean>> | null;
  status: string;
  images: string[];
  is_new_arrival: boolean;
  is_best_seller: boolean;
  is_featured?: boolean | null;
  description: string;
}

export interface ProductPagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  availableCount: number;
}

export interface ProductsApiResponse {
  products: Product[];
  pagination: ProductPagination;
}

export function mapProductRow(row: ProductRow): Product {
  return {
    id: String(row.id),
    sku: row.sku,
    name: row.name,
    brand: row.brand as BrandName,
    category: row.category as CategoryName,
    tags:
      Array.isArray(row.tags) && row.tags.length > 0
        ? (row.tags as CategoryName[])
        : [row.category as CategoryName],
    mrp:
      row.mrp !== null && row.mrp !== undefined && Number(row.mrp) > 0
        ? Number(row.mrp)
        : undefined,
    packSize: row.pack_size,
    sizeRange: row.size_range,
    colors: Array.isArray(row.colors) && row.colors.length > 0 ? row.colors : ["Standard"],
    stockMatrix:
      row.stock_matrix && typeof row.stock_matrix === "object"
        ? row.stock_matrix
        : {},
    status: row.status as StockStatus,
    images:
      Array.isArray(row.images) && row.images.length > 0
        ? row.images.slice(0, 8)
        : ["/images/prod-sandal.jpg"],
    isNewArrival: Boolean(row.is_new_arrival),
    isBestSeller: Boolean(row.is_best_seller),
    isFeatured: Boolean(row.is_featured),
    description: row.description || "",
  };
}

/**
 * Formats MRP as a whole number when paise is .00 (e.g. 249.00 -> "249"),
 * and always shows 2 decimal places when non-zero paise exists (e.g. 249.5 -> "249.50").
 */
export function formatMrp(value: number | string | null | undefined): string {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return "";
  return Number.isInteger(num) ? String(num) : num.toFixed(2);
}
