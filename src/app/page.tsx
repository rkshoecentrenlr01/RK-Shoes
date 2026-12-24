"use client";

import React, { useState } from "react";
import { Layers, ShoppingCart } from "lucide-react";
import CatalogSection from "@/components/CatalogSection";
import CelebrationBanner from "@/components/CelebrationBanner";
import { BrandName } from "@/types/catalog";

export default function HomePage() {
  const [selectedBrand, setSelectedBrand] = useState<"All" | BrandName>("All");

  return (
    <div>
      {/* Admin-Uploaded Celebration Poster Banner (Auto-hides when none exist) */}
      <CelebrationBanner />

      {/* Main Live Catalog — Opens Directly on All Screen Sizes */}
      <CatalogSection
        selectedBrand={selectedBrand}
        onBrandChange={setSelectedBrand}
      />

      {/* How to Order */}
      <section className="bg-zinc-50 border-t border-zinc-200 py-10 sm:py-14">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
              How to Order
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-brand-ink">
              Place Your Carton Order in 2 Simple Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto">
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-zinc-200 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-brand-red-light text-brand-red flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-brand-ink">
                1. Filter by Brand &amp; Category
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Select Walkaroo, VKC, or Paragon and narrow down items by SKU
                code, category, and size range.
              </p>
            </div>

            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-zinc-200 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-brand-red-light text-brand-red flex items-center justify-center">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-brand-ink">
                2. Add Cartons &amp; Submit
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Add your required cartons to the cart, enter your shop details,
                and submit your order straight to dispatch.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
