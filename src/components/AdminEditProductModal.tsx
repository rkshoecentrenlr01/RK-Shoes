"use client";

import React, { useMemo, useState } from "react";
import { X, Upload, Trash2, Check, Loader2, Save } from "lucide-react";
import {
  BrandName,
  CategoryName,
  Product,
  StockStatus,
} from "@/types/catalog";
import { parseSizeList } from "@/lib/sizes";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { removeBackgroundToPng } from "@/lib/removeBg";
import { updateProduct } from "@/services/adminService";

const BRANDS: BrandName[] = ["Walkaroo", "VKC", "Paragon", "Others"];
const CATEGORIES: CategoryName[] = [
  "Mens",
  "Womens",
  "EVA",
  "Shoes",
  "Hawai",
  "Boys",
  "Girls",
  "Kids",
];
const STATUSES: { value: StockStatus; label: string }[] = [
  { value: "AVAILABLE", label: "Available" },
  { value: "LOW_STOCK", label: "Low Stock" },
  { value: "OUT_OF_STOCK", label: "Out of Stock" },
];

interface AdminEditProductModalProps {
  product: Product;
  onClose: () => void;
  onSaved: (updated: Product) => void;
}

export default function AdminEditProductModal({
  product,
  onClose,
  onSaved,
}: AdminEditProductModalProps) {
  const [tab, setTab] = useState<"details" | "matrix">("details");

  const [sku, setSku] = useState(product.sku);
  const [name, setName] = useState(product.name);
  const [brand, setBrand] = useState<BrandName>(product.brand);
  const [category, setCategory] = useState<CategoryName>(product.category);
  const [selectedTags, setSelectedTags] = useState<CategoryName[]>(
    product.tags && product.tags.length > 0 ? product.tags : [product.category]
  );
  const [mrp, setMrp] = useState(product.mrp ? String(product.mrp) : "");
  const [sizeRange, setSizeRange] = useState(product.sizeRange);
  const [colorsInput, setColorsInput] = useState(product.colors.join(", "));
  const [status, setStatus] = useState<StockStatus>(product.status);
  const [isNewArrival, setIsNewArrival] = useState(Boolean(product.isNewArrival));
  const [description, setDescription] = useState(product.description || "");
  const [images, setImages] = useState<string[]>(product.images.slice(0, 4));
  const [stockMatrix, setStockMatrix] = useState<
    Record<string, Record<string, boolean>>
  >(() => product.stockMatrix || {});

  const [mobileMatrixColor, setMobileMatrixColor] = useState(
    product.colors[0] || "Standard"
  );
  const [uploading, setUploading] = useState(false);
  const [autoCutout, setAutoCutout] = useState(true);
  const [uploadStatus, setUploadStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const parsedColors = useMemo(() => {
    const list = colorsInput
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    return list.length > 0 ? [...new Set(list)] : ["Standard"];
  }, [colorsInput]);

  const parsedSizes = useMemo(() => parseSizeList(sizeRange), [sizeRange]);

  const activeMobileColor = parsedColors.includes(mobileMatrixColor)
    ? mobileMatrixColor
    : parsedColors[0];

  const isCellAvailable = (color: string, size: string) => {
    const val = stockMatrix[color]?.[size];
    return val !== false;
  };

  const toggleCell = (color: string, size: string) => {
    const current = isCellAvailable(color, size);
    setStockMatrix((prev) => ({
      ...prev,
      [color]: {
        ...(prev[color] || {}),
        [size]: !current,
      },
    }));
  };

  const setRowAll = (color: string, value: boolean) => {
    const nextRow: Record<string, boolean> = {};
    parsedSizes.forEach((sz) => {
      nextRow[sz] = value;
    });
    setStockMatrix((prev) => ({
      ...prev,
      [color]: nextRow,
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (images.length + files.length > 4) {
      setErrorMsg("Maximum 4 images allowed per product.");
      e.target.value = "";
      return;
    }

    setUploading(true);
    setErrorMsg("");
    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        let file = files[i];
        const prefix = files.length > 1 ? `[${i + 1}/${files.length}] ` : "";
        if (autoCutout) {
          file = await removeBackgroundToPng(file, (msg) =>
            setUploadStatus(`${prefix}${msg}`)
          );
        }
        setUploadStatus(`${prefix}Uploading to Cloudinary...`);
        const url = await uploadImageToCloudinary(file);
        uploadedUrls.push(url);
      }
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 4));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      setUploadStatus("");
      e.target.value = "";
    }
  };

  const handleSave = async () => {
    if (!sku.trim() || !name.trim()) {
      setErrorMsg("SKU and Product Name are required.");
      setTab("details");
      return;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      const mrpNum = Number(mrp);
      const updated = await updateProduct(product.id, {
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        brand,
        category,
        tags: selectedTags.length > 0 ? selectedTags : [category],
        mrp:
          Number.isFinite(mrpNum) && mrpNum > 0
            ? Math.round(mrpNum * 100) / 100
            : undefined,
        sizeRange: sizeRange.trim() || "6 - 10",
        colors: parsedColors,
        status,
        isNewArrival,
        description: description.trim(),
        images: images.length > 0 ? images.slice(0, 4) : ["/images/prod-sandal.jpg"],
        stockMatrix,
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-3xl max-h-[95vh] sm:max-h-[90vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-zinc-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-zinc-200 shrink-0">
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-red">
              Edit Product
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-brand-ink truncate">
              {product.sku} — {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full border border-zinc-200 text-zinc-500 hover:text-brand-ink shrink-0"
            aria-label="Close edit modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-200 px-4 sm:px-6 shrink-0 bg-zinc-50/70">
          <button
            type="button"
            onClick={() => setTab("details")}
            className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              tab === "details"
                ? "border-brand-red text-brand-red"
                : "border-transparent text-zinc-600 hover:text-brand-ink"
            }`}
          >
            Product Details
          </button>
          <button
            type="button"
            onClick={() => setTab("matrix")}
            className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              tab === "matrix"
                ? "border-brand-red text-brand-red"
                : "border-transparent text-zinc-600 hover:text-brand-ink"
            }`}
          >
            Color &times; Size Availability
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-brand-red-light border border-red-200 text-brand-red text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {tab === "details" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-brand-ink mb-1">
                    SKU *
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-brand-ink mb-1">
                    MRP (&#8377;)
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
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-ink mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-brand-ink mb-1">
                    Brand
                  </label>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value as BrandName)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 bg-white focus:outline-none focus:border-brand-red"
                  >
                    {BRANDS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-brand-ink mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as CategoryName)
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 bg-white focus:outline-none focus:border-brand-red"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-brand-ink mb-1">
                    Overall Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StockStatus)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 bg-white focus:outline-none focus:border-brand-red"
                  >
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-brand-ink">
                  Category Tags (select one or more)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((tag) => {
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-brand-ink mb-1">
                    Size Range
                  </label>
                  <input
                    type="text"
                    value={sizeRange}
                    onChange={(e) => setSizeRange(e.target.value)}
                    placeholder="e.g. 6 - 10"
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
                    placeholder="e.g. Black, Brown, Blue"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-ink mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-brand-red"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-brand-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                  className="w-4 h-4 accent-brand-red rounded"
                />
                Mark as New Lot / New Arrival
              </label>

              {/* Images Manager (max 4) */}
              <div className="space-y-2 pt-2 border-t border-zinc-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-brand-ink">
                    Product Images ({images.length}/4)
                  </span>
                  {images.length < 4 && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-xs font-bold text-brand-ink cursor-pointer">
                      {uploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      {uploading ? (uploadStatus || "Processing...") : "Add Image"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploading}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {images.length < 4 && (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCutout}
                      onChange={(e) => setAutoCutout(e.target.checked)}
                      className="w-3.5 h-3.5 accent-brand-red rounded"
                    />
                    <span>Auto-remove background (transparent PNG cutout)</span>
                  </label>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {images.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      style={{
                        backgroundColor: "#FFFFFF",
                        backgroundImage: "url('/images/bg-card.svg')",
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                      className="relative rounded-xl border border-zinc-200 p-2 aspect-square flex items-center justify-center overflow-hidden"
                    >
                      <img
                        src={url}
                        alt={`Product ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-white/95 border border-zinc-200 text-zinc-500 hover:text-brand-red shadow-sm"
                        aria-label={`Remove image ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-zinc-600">
                Toggle availability for each <strong>Color &times; Size</strong>.
                Unavailable sizes will be disabled in the wholesale catalog so
                buyers cannot order them.
              </p>

              {/* Desktop / Tablet Matrix Table */}
              <div className="hidden sm:block overflow-x-auto border border-zinc-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-200">
                    <tr>
                      <th className="text-left px-3 py-2.5 font-bold text-brand-ink">
                        Color
                      </th>
                      {parsedSizes.map((sz) => (
                        <th
                          key={sz}
                          className="text-center px-2 py-2.5 font-bold text-brand-ink"
                        >
                          {sz}
                        </th>
                      ))}
                      <th className="text-right px-3 py-2.5 font-bold text-zinc-500">
                        Quick
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {parsedColors.map((color) => (
                      <tr key={color} className="hover:bg-zinc-50/60">
                        <td className="px-3 py-2.5 font-bold text-brand-ink whitespace-nowrap">
                          {color}
                        </td>
                        {parsedSizes.map((sz) => {
                          const avail = isCellAvailable(color, sz);
                          return (
                            <td key={sz} className="px-2 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => toggleCell(color, sz)}
                                title={`${color} / Size ${sz}: ${
                                  avail ? "Available" : "Out of Stock"
                                }`}
                                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center border font-bold transition-colors ${
                                  avail
                                    ? "bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                                    : "bg-zinc-100 border-zinc-200 text-zinc-400 hover:bg-zinc-200"
                                }`}
                              >
                                {avail ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <X className="w-4 h-4" />
                                )}
                              </button>
                            </td>
                          );
                        })}
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => setRowAll(color, true)}
                              className="px-2 py-1 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            >
                              All On
                            </button>
                            <button
                              type="button"
                              onClick={() => setRowAll(color, false)}
                              className="px-2 py-1 rounded-md text-[10px] font-bold bg-zinc-100 text-zinc-600 border border-zinc-200 hover:bg-zinc-200"
                            >
                              All Off
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Horizontal Rows (no horizontal scroll needed) */}
              <div className="sm:hidden space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {parsedColors.map((color) => {
                    const active = activeMobileColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setMobileMatrixColor(color)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                          active
                            ? "bg-brand-red text-white border-brand-red"
                            : "bg-white text-zinc-700 border-zinc-200"
                        }`}
                      >
                        {color}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRowAll(activeMobileColor, true)}
                    className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                  >
                    Mark All Available
                  </button>
                  <button
                    type="button"
                    onClick={() => setRowAll(activeMobileColor, false)}
                    className="flex-1 py-1.5 rounded-lg text-xs font-bold bg-zinc-100 text-zinc-600 border border-zinc-200"
                  >
                    Mark All Out
                  </button>
                </div>

                <div className="space-y-1.5">
                  {parsedSizes.map((sz) => {
                    const avail = isCellAvailable(activeMobileColor, sz);
                    return (
                      <div
                        key={sz}
                        className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 bg-zinc-50/70"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-white border border-zinc-300 text-xs font-extrabold text-brand-ink flex items-center justify-center">
                            {sz}
                          </span>
                          <span className="text-xs font-bold text-brand-ink">
                            Size {sz}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCell(activeMobileColor, sz)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            avail
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-zinc-200 text-zinc-600 border-zinc-300"
                          }`}
                        >
                          {avail ? "Available" : "Out of Stock"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-zinc-200 bg-zinc-50 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-bold text-zinc-700 hover:bg-zinc-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white text-xs font-bold shadow-sm"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
