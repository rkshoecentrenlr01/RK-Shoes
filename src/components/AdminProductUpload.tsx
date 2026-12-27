"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import {
  PlusCircle,
  Upload,
  FileSpreadsheet,
  Download,
  ImagePlus,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { removeBackgroundToPng } from "@/lib/removeBg";
import { bulkUpsertProducts, createProduct } from "@/services/adminService";
import {
  BrandName,
  CategoryName,
  Product,
  StockStatus,
} from "@/types/catalog";

const BRAND_OPTIONS: BrandName[] = ["Walkaroo", "VKC", "Paragon", "Others"];
const CATEGORY_OPTIONS: CategoryName[] = [
  "Mens",
  "Womens",
  "EVA",
  "Shoes",
  "Hawai",
  "Boys",
  "Girls",
  "Kids",
];

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function normalizeBrand(val: unknown): BrandName {
  const s = String(val || "").trim().toLowerCase();
  if (s.includes("vkc")) return "VKC";
  if (s.includes("paragon")) return "Paragon";
  if (s.includes("walkaroo")) return "Walkaroo";
  return "Others";
}

function normalizeCategory(val: unknown): CategoryName {
  const s = String(val || "").trim().toLowerCase();
  if (s.includes("girl")) return "Girls";
  if (s.includes("kid") || s.includes("child")) return "Kids";
  if (s.includes("boy")) return "Boys";
  if (s.includes("women") || s.includes("ladies")) return "Womens";
  if (s.includes("clog") || s.includes("eva") || s.includes("slide"))
    return "EVA";
  if (s.includes("sport") || s.includes("casual") || s.includes("shoe"))
    return "Shoes";
  if (s.includes("hawai") || s.includes("flip")) return "Hawai";
  return "Mens";
}

function normalizeStatus(val: unknown): StockStatus {
  const s = String(val || "").trim().toUpperCase();
  if (s.includes("LOW")) return "LOW_STOCK";
  if (s.includes("OUT")) return "OUT_OF_STOCK";
  return "AVAILABLE";
}

interface AdminProductUploadProps {
  onProductChanged?: () => void;
}

export default function AdminProductUpload({
  onProductChanged,
}: AdminProductUploadProps) {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSavingSingle, setIsSavingSingle] = useState(false);
  const [isImportingBulk, setIsImportingBulk] = useState(false);

  // Single Product State
  const [brand, setBrand] = useState<BrandName>("Walkaroo");
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryName>("Mens");
  const [selectedTags, setSelectedTags] = useState<CategoryName[]>(["Mens"]);
  const [mrp, setMrp] = useState("");
  const [sizeRange, setSizeRange] = useState("6 - 10");
  const [colorsInput, setColorsInput] = useState("Black / Red");
  const [status, setStatus] = useState<StockStatus>("AVAILABLE");
  const [description, setDescription] = useState("");
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [autoCutout, setAutoCutout] = useState(true);
  const [uploadStatus, setUploadStatus] = useState("");

  // Bulk Upload State
  const [parsedPreview, setParsedPreview] = useState<Omit<Product, "id">[]>(
    []
  );
  const [fileName, setFileName] = useState("");

  const handleSingleImagesUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = Math.max(0, 8 - uploadedImages.length);
    if (remaining === 0) {
      setErrorMsg("Maximum 8 images allowed per product.");
      e.target.value = "";
      return;
    }
    const filesToUpload = files.slice(0, remaining);

    setErrorMsg("");
    setIsUploadingImages(true);
    try {
      const urls: string[] = [];
      for (let i = 0; i < filesToUpload.length; i++) {
        let file = filesToUpload[i];
        const prefix =
          filesToUpload.length > 1 ? `[${i + 1}/${filesToUpload.length}] ` : "";
        if (autoCutout) {
          file = await removeBackgroundToPng(file, (msg) =>
            setUploadStatus(`${prefix}${msg}`)
          );
        }
        setUploadStatus(`${prefix}Uploading to Cloudinary...`);
        const url = await uploadImageToCloudinary(file);
        urls.push(url);
      }
      setUploadedImages((prev) => [...prev, ...urls].slice(0, 8));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Image upload to Cloudinary failed."
      );
    } finally {
      setIsUploadingImages(false);
      setUploadStatus("");
      e.target.value = "";
    }
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setIsSavingSingle(true);

    try {
      const combinedImages = [...uploadedImages];
      if (combinedImages.length === 0) {
        combinedImages.push("/images/prod-sandal.jpg");
      }

      const colors = colorsInput
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

      const created = await createProduct({
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        brand,
        category,
        tags: selectedTags.length > 0 ? selectedTags : [category],
        mrp: mrp ? Number(mrp) : undefined,
        packSize: 1,
        sizeRange: sizeRange.trim() || "6 - 10",
        colors: colors.length > 0 ? colors : ["Standard"],
        status,
        images: combinedImages.slice(0, 8),
        isNewArrival: true,
        description:
          description.trim() || `${brand} ${name.trim()} wholesale footwear.`,
      });

      setSuccessMsg(
        `Saved "${created.name}" (${created.sku}) to Neon DB with ${created.images.length} image(s).`
      );
      setSku("");
      setName("");
      setMrp("");
      setDescription("");
      setUploadedImages([]);
      onProductChanged?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save product."
      );
    } finally {
      setIsSavingSingle(false);
    }
  };

  const handleExcelOrCsvFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setSuccessMsg("");
    setFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array" });
      const firstSheet = wb.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        wb.Sheets[firstSheet]
      );

      if (rows.length === 0) {
        setErrorMsg("The uploaded sheet has no data rows.");
        setParsedPreview([]);
        return;
      }

      const mapped: Omit<Product, "id">[] = rows
        .filter((r) => r.sku || r.SKU || r.name || r.Name)
        .map((r, idx) => {
          const rawImagesStr = String(
            r.images || r.Images || r.image || ""
          ).trim();
          const resolvedImages = (
            rawImagesStr.includes("|") || rawImagesStr.includes("cloudinary.com")
              ? rawImagesStr.split("|")
              : rawImagesStr.split(/[|,]/)
          )
            .map((s) => s.trim())
            .filter(Boolean);

          if (resolvedImages.length === 0) {
            resolvedImages.push("/images/prod-sandal.jpg");
          }

          const rawColors = String(r.colors || r.Colors || "Standard")
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean);

          const normalizedCat = normalizeCategory(r.category || r.Category);
          const rawTagsStr = String(r.tags || r.Tags || "").trim();
          const parsedTags: CategoryName[] = rawTagsStr
            ? [
                ...new Set(
                  rawTagsStr
                    .split(/[|,]/)
                    .map((t) => normalizeCategory(t))
                ),
              ]
            : [normalizedCat];

          const mrpVal = Number(r.mrp || r.MRP || 0);
          return {
            sku: String(r.sku || r.SKU || `SKU-${idx + 1}`).trim().toUpperCase(),
            name: String(r.name || r.Name || "Footwear Item").trim(),
            brand: normalizeBrand(r.brand || r.Brand),
            category: normalizedCat,
            tags: parsedTags,
            mrp:
              Number.isFinite(mrpVal) && mrpVal > 0
                ? Math.round(mrpVal * 100) / 100
                : undefined,
            packSize: 1,
            sizeRange: String(r.sizeRange || r.SizeRange || "6 - 10").trim(),
            colors: rawColors.length > 0 ? rawColors : ["Standard"],
            status: normalizeStatus(r.status || r.Status),
            images: resolvedImages.slice(0, 8),
            isNewArrival: true,
            description: String(
              r.description || r.Description || "Wholesale footwear item."
            ).trim(),
          };
        });

      setParsedPreview(mapped);
    } catch {
      setErrorMsg(
        "Could not parse file. Please upload a valid .xlsx, .xls, or .csv file."
      );
      setParsedPreview([]);
    }
    e.target.value = "";
  };

  const confirmBulkImport = async () => {
    if (parsedPreview.length === 0) return;
    setErrorMsg("");
    setSuccessMsg("");
    setIsImportingBulk(true);
    try {
      const { upsertedCount, skipped } = await bulkUpsertProducts(parsedPreview);
      setSuccessMsg(
        `Imported/updated ${upsertedCount} products in Neon PostgreSQL from "${fileName}"${
          skipped.length > 0 ? ` (${skipped.length} skipped)` : ""
        }.`
      );
      setParsedPreview([]);
      setFileName("");
      onProductChanged?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Bulk import to Neon failed."
      );
    } finally {
      setIsImportingBulk(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-6 space-y-5">
      {/* Header & Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100">
        <div>
          <h2 className="text-lg font-extrabold text-brand-ink">
            Add Products to Catalog
          </h2>
          <p className="text-xs text-zinc-500">
            Add a single item with multiple photos or bulk import via Excel /
            CSV.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setMode("single");
              setSuccessMsg("");
              setErrorMsg("");
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              mode === "single"
                ? "bg-brand-red text-white shadow-sm"
                : "text-zinc-600 hover:bg-white"
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Single Product
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("bulk");
              setSuccessMsg("");
              setErrorMsg("");
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              mode === "bulk"
                ? "bg-brand-red text-white shadow-sm"
                : "text-zinc-600 hover:bg-white"
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel / CSV Bulk
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-brand-red-light border border-red-200 text-brand-red text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Mode 1: Single Product Form */}
      {mode === "single" && (
        <form onSubmit={handleSingleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1">
                Brand *
              </label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value as BrandName)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 bg-white focus:outline-none focus:border-brand-red"
              >
                {BRAND_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1">
                SKU Code *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. WLK-7701"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1">
                Stock Status *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StockStatus)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 bg-white focus:outline-none focus:border-brand-red"
              >
                <option value="AVAILABLE">Available</option>
                <option value="LOW_STOCK">Low Stock</option>
                <option value="OUT_OF_STOCK">Out of Stock</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-brand-ink">
              Category Tags (select one or more)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_OPTIONS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setSelectedTags((prev) => {
                        const next = prev.includes(tag)
                          ? prev.filter((t) => t !== tag)
                          : [...prev, tag];
                        const safe = next.length > 0 ? next : [tag];
                        if (!safe.includes(category)) setCategory(safe[0]);
                        return safe;
                      });
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                      active
                        ? "bg-brand-red text-white border-brand-red"
                        : "bg-white text-zinc-600 border-zinc-200 hover:border-brand-red"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Walkaroo Aero-Grip Sport Sandal"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryName)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 bg-white focus:outline-none focus:border-brand-red"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1">
                MRP (₹)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={mrp}
                onChange={(e) => setMrp(e.target.value)}
                placeholder="e.g. 299.00"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1">
                Available Size Range *
              </label>
              <input
                type="text"
                required
                value={sizeRange}
                onChange={(e) => setSizeRange(e.target.value)}
                placeholder="e.g. 6 - 10 or 6, 7, 8, 9"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-brand-ink mb-1">
                Colors (comma-separated)
              </label>
              <input
                type="text"
                value={colorsInput}
                onChange={(e) => setColorsInput(e.target.value)}
                placeholder="Black / Red, Navy / Grey"
                className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
              />
            </div>
          </div>

          {/* Multi-Image Upload */}
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold text-brand-ink">
                Product Images (Multiple Supported)
              </span>
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-zinc-300 hover:border-brand-red text-xs font-bold text-brand-ink w-fit ${
                  isUploadingImages
                    ? "opacity-60 cursor-wait"
                    : "cursor-pointer"
                }`}
              >
                {isUploadingImages ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 text-brand-red animate-spin" />
                    {uploadStatus || "Processing..."}
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-3.5 h-3.5 text-brand-red" />
                    Upload Photos
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={isUploadingImages}
                  onChange={handleSingleImagesUpload}
                  className="hidden"
                />
              </label>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoCutout}
                onChange={(e) => setAutoCutout(e.target.checked)}
                className="w-3.5 h-3.5 accent-brand-red rounded"
              />
              <span>
                Auto-remove background (transparent PNG cutout)
              </span>
            </label>

            {uploadedImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {uploadedImages.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative w-16 h-16 rounded-lg border border-zinc-200 bg-white p-1"
                  >
                    <img
                      src={src}
                      alt={`Upload ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setUploadedImages((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-brand-ink text-white flex items-center justify-center"
                      aria-label="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-ink mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short details about sole, material, or strap..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
            />
          </div>

          <button
            type="submit"
            disabled={isUploadingImages || isSavingSingle}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors"
          >
            {isSavingSingle ? "Saving to Database..." : "Add Product to Catalog"}
          </button>
        </form>
      )}

      {/* Mode 2: Bulk Excel / CSV Upload */}
      {mode === "bulk" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-zinc-600 space-y-1">
              <p className="font-bold text-brand-ink">
                Step 1: Download &amp; Test with Our Sample Excel File
              </p>
              <p>
                Includes 4 multi-image SKUs using{" "}
                <code className="font-semibold">|</code> separated image paths
                in the <code className="font-semibold">images</code> column.
              </p>
            </div>
            <a
              href="/samples/rk-shoes-bulk-sample.xlsx"
              download="rk-shoes-bulk-sample.xlsx"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-zinc-300 hover:border-brand-ink text-brand-ink text-xs font-bold shrink-0"
            >
              <Download className="w-4 h-4 text-brand-red" />
              Download Sample Excel (.xlsx)
            </a>
          </div>

          {/* Upload Sheet */}
          <label className="p-6 rounded-xl border-2 border-dashed border-red-200 hover:border-brand-red bg-brand-red-light/30 cursor-pointer flex flex-col items-center justify-center text-center gap-2">
            <Upload className="w-6 h-6 text-brand-red" />
            <span className="text-xs font-bold text-brand-ink">
              Step 2: Upload Excel (.xlsx / .xls) or CSV
            </span>
            <span className="text-[11px] text-zinc-500">
              {fileName
                ? `Loaded: ${fileName}`
                : "Click to choose your Excel or CSV file (with images column)"}
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelOrCsvFile}
              className="hidden"
            />
          </label>

          {/* Preview & Confirm */}
          {parsedPreview.length > 0 && (
            <div className="p-4 rounded-xl border border-zinc-200 bg-white space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-sm font-bold text-brand-ink">
                  Preview: {parsedPreview.length} products ready to import
                </p>
                <button
                  type="button"
                  disabled={isImportingBulk}
                  onClick={confirmBulkImport}
                  className="px-5 py-2 rounded-xl bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white text-xs font-bold shadow-sm"
                >
                  {isImportingBulk
                    ? "Importing to Neon..."
                    : `Confirm & Import All (${parsedPreview.length})`}
                </button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {parsedPreview.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-zinc-50 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="w-9 h-9 rounded object-contain bg-white border border-zinc-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-brand-ink truncate">
                          {item.brand} • {item.sku} — {item.name}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {item.images.length} image(s) • {item.sizeRange} •{" "}
                          {item.status}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
