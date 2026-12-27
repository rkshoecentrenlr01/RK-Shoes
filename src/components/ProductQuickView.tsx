"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, Plus, Minus, ShoppingBag, Check } from "lucide-react";
import { Product } from "@/types/catalog";
import { useStore } from "@/context/StoreContext";
import { parseSizeList, sumSizeQuantities } from "@/lib/sizes";
import { formatMrp } from "@/lib/products";
import ProductImageCarousel from "./ProductImageCarousel";

const CARD_BG_STYLE: React.CSSProperties = {
  backgroundColor: "#FFFFFF",
  backgroundImage: "url('/images/bg-card.svg')",
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
};

interface ProductQuickViewProps {
  product: Product | null;
  onClose: () => void;
}

export default function ProductQuickView({
  product,
  onClose,
}: ProductQuickViewProps) {
  const { addToCart } = useStore();
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [colorImageKey, setColorImageKey] = useState(0);
  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>(
    {}
  );

  const sizes = useMemo(
    () => (product ? parseSizeList(product.sizeRange) : []),
    [product]
  );

  useEffect(() => {
    if (product) {
      setSelectedColor(product.colors[0] || "");
      setSizeQuantities({});
    }
  }, [product]);

  if (!product) return null;

  const activeColor = selectedColor || product.colors[0];
  const isOut = product.status === "OUT_OF_STOCK";
  const totalPairs = sumSizeQuantities(sizeQuantities);

  const setSizeQty = (size: string, qty: number) => {
    const safeQty = Math.max(0, Math.floor(qty));
    setSizeQuantities((prev) => ({ ...prev, [size]: safeQty }));
  };

  const toggleSizeCircle = (size: string) => {
    const current = sizeQuantities[size] || 0;
    setSizeQty(size, current > 0 ? 0 : 1);
  };

  const handleAdd = () => {
    if (isOut || totalPairs <= 0) return;
    addToCart(product, activeColor, sizeQuantities);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-zinc-200 grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 p-2 rounded-full bg-white/95 border border-zinc-200 text-zinc-600 hover:text-brand-ink"
          aria-label="Close quick view"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Image */}
        <div
          style={CARD_BG_STYLE}
          className="p-6 sm:p-8 flex items-center justify-center border-b md:border-b-0 md:border-r border-zinc-100"
        >
          <div className="w-full max-w-[220px] sm:max-w-[260px] aspect-square group">
            <ProductImageCarousel
              images={product.images}
              alt={product.name}
              isMuted={isOut}
              activeIndex={Math.max(0, product.colors.indexOf(activeColor))}
              interactionKey={colorImageKey}
            />
          </div>
        </div>

        {/* Details & Size Circles */}
        <div className="p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-brand-red-light text-brand-red">
                {product.brand}
              </span>
              <span className="text-xs font-semibold text-zinc-500">
                SKU: {product.sku}
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-brand-ink leading-snug">
              {product.name}
            </h3>

            {product.mrp != null && Number(product.mrp) > 0 && (
              <p className="text-base font-extrabold text-brand-red">
                MRP ₹{formatMrp(product.mrp)}
              </p>
            )}

            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              {product.description}
            </p>

            {/* Color Selector */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-xs font-bold text-brand-ink">
                Select Colorway
              </span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => {
                  const selected = activeColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c);
                        setColorImageKey((k) => k + 1);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        selected
                          ? "border-brand-red bg-brand-red-light text-brand-red"
                          : "border-zinc-200 text-zinc-700 hover:border-zinc-300"
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Per-Size Circle & Pair Quantity Picker */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-ink">
                  Select Sizes &amp; Pairs ({product.sizeRange})
                </span>
              </div>

              {/* Option 2: Compact Size Circles + On-Demand Horizontal Qty Rows */}
              <div className="flex flex-wrap items-center gap-2">
                {sizes.map((size) => {
                  const sizeAvail =
                    !isOut &&
                    product.stockMatrix?.[activeColor]?.[size] !== false;
                  const qty = sizeAvail ? sizeQuantities[size] || 0 : 0;
                  const isActive = qty > 0;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!sizeAvail}
                      onClick={() => toggleSizeCircle(size)}
                      title={
                        sizeAvail
                          ? isActive
                            ? `Remove Size ${size}`
                            : `Select Size ${size}`
                          : `Size ${size} Out of Stock`
                      }
                      className={`relative w-10 h-10 rounded-full text-xs font-extrabold flex items-center justify-center border transition-all shrink-0 ${
                        !sizeAvail
                          ? "bg-zinc-100 text-zinc-400 border-zinc-200 line-through cursor-not-allowed"
                          : isActive
                          ? "bg-brand-red text-white border-brand-red shadow-sm"
                          : "bg-white text-brand-ink border-zinc-300 hover:border-brand-red hover:text-brand-red"
                      }`}
                    >
                      {size}
                      {isActive && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-ink text-white text-[9px] font-extrabold flex items-center justify-center border border-white shadow-sm">
                          {qty}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {sizes.some(
                (sz) =>
                  !isOut &&
                  product.stockMatrix?.[activeColor]?.[sz] !== false &&
                  (sizeQuantities[sz] || 0) > 0
              ) ? (
                <div className="space-y-1.5 pt-1">
                  {sizes
                    .filter(
                      (sz) =>
                        !isOut &&
                        product.stockMatrix?.[activeColor]?.[sz] !== false &&
                        (sizeQuantities[sz] || 0) > 0
                    )
                    .map((size) => {
                      const qty = sizeQuantities[size] || 0;
                      return (
                        <div
                          key={size}
                          className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border border-brand-red/30 bg-brand-red-light/30"
                        >
                          <span className="text-xs font-extrabold text-brand-ink">
                            Sz {size}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <div className="inline-flex items-center bg-white border border-zinc-200 rounded-lg overflow-hidden shrink-0">
                              <button
                                type="button"
                                onClick={() => setSizeQty(size, qty - 1)}
                                className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:bg-zinc-100"
                                aria-label={`Decrease pairs for size ${size}`}
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={qty}
                                onChange={(e) =>
                                  setSizeQty(size, Number(e.target.value) || 0)
                                }
                                className="w-10 h-7 text-center text-xs font-bold bg-white border-x border-zinc-200 focus:outline-none"
                                aria-label={`Pairs for size ${size}`}
                              />
                              <button
                                type="button"
                                onClick={() => setSizeQty(size, qty + 1)}
                                className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:bg-zinc-100"
                                aria-label={`Increase pairs for size ${size}`}
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSizeQty(size, 0)}
                              className="p-1 rounded-md text-brand-red hover:bg-brand-red-light shrink-0"
                              aria-label={`Remove size ${size}`}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <p className="text-[11px] text-zinc-400">
                  {isOut
                    ? "Currently out of stock."
                    : "Tap size circle(s) above to add pairs."}
                </p>
              )}
            </div>
          </div>

          {/* Total & Add to Cart */}
          <div className="pt-4 border-t border-zinc-200 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-zinc-600">
                Total Selected
              </span>
              <span className="text-base font-extrabold text-brand-ink">
                {totalPairs} pair{totalPairs === 1 ? "" : "s"}
              </span>
            </div>

            <button
              type="button"
              disabled={isOut || totalPairs <= 0}
              onClick={handleAdd}
              className={`w-full py-3 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                isOut || totalPairs <= 0
                  ? "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                  : "bg-brand-red hover:bg-brand-red-dark text-white shadow-sm"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              {isOut
                ? "Currently Out of Stock"
                : totalPairs <= 0
                ? "Select Sizes & Pairs Above"
                : `Add ${totalPairs} Pair${totalPairs === 1 ? "" : "s"} to Cart`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
