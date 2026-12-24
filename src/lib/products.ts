import { BrandName, CategoryName, Product, StockStatus } from "@/types/catalog";

export interface ProductRow {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  tags?: string[] | null;
  mrp: number | null;
  pack_size: number;
  size_range: string;
  colors: string[];
  stock_matrix?: Record<string, Record<string, boolean>> | null;
  status: string;
  images: string[];
  is_new_arrival: boolean;
  is_best_seller: boolean;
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
    mrp: typeof row.mrp === "number" ? row.mrp : undefined,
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
        ? row.images.slice(0, 4)
        : ["/images/prod-sandal.jpg"],
    isNewArrival: Boolean(row.is_new_arrival),
    isBestSeller: Boolean(row.is_best_seller),
    description: row.description || "",
  };
}
