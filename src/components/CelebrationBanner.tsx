"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSiteData } from "@/context/SiteDataContext";

export default function CelebrationBanner() {
  const { posters } = useSiteData();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (posters.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % posters.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [posters.length]);

  if (posters.length === 0) return null;

  const activePoster = posters[index % posters.length];

  return (
    <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
      <div className="relative rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-50 shadow-sm group">
        <img
          src={activePoster.imageUrl}
          alt={activePoster.title || "RK Shoes Celebration Poster"}
          className="w-full max-h-[260px] sm:max-h-[360px] lg:max-h-[420px] object-cover sm:object-contain bg-gradient-to-r from-zinc-50 via-white to-zinc-50 mx-auto block"
        />

        {activePoster.title && (
          <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 bg-black/65 backdrop-blur-sm text-white px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow">
            {activePoster.title}
          </div>
        )}

        {posters.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setIndex((prev) => (prev - 1 + posters.length) % posters.length)
              }
              aria-label="Previous poster"
              className="hidden sm:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-zinc-200 text-brand-ink shadow opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % posters.length)}
              aria-label="Next poster"
              className="hidden sm:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-zinc-200 text-brand-ink shadow opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-white/90 px-2.5 py-1 rounded-full shadow-sm">
              {posters.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Show poster ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-5 bg-brand-red" : "w-1.5 bg-zinc-300"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
