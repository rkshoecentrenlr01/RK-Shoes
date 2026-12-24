"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ProductImageCarouselProps {
  images: string[];
  alt: string;
  isMuted?: boolean;
  onImageClick?: () => void;
  compact?: boolean;
  activeIndex?: number;
  interactionKey?: number;
}

export default function ProductImageCarousel({
  images,
  alt,
  isMuted = false,
  onImageClick,
  compact = false,
  activeIndex,
  interactionKey,
}: ProductImageCarouselProps) {
  const safeImages =
    images && images.length > 0 ? images : ["/images/prod-sandal.jpg"];
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = safeImages.length;

  useEffect(() => {
    setIndex(0);
  }, [count]);

  // Immediately jump to the selected color's image when user clicks a color
  useEffect(() => {
    if (typeof activeIndex === "number" && activeIndex >= 0 && count > 0) {
      setIndex(activeIndex % count);
    }
  }, [activeIndex, interactionKey, count]);

  // Auto-advance every 5 seconds; resets cleanly after color click or pause
  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 5000);
    return () => clearInterval(timer);
  }, [count, isPaused, interactionKey]);

  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIndex((prev) => (prev - 1 + count) % count);
  };

  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIndex((prev) => (prev + 1) % count);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null && count > 1) {
      const diff = touchStartX.current - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 28) {
        if (diff > 0) {
          setIndex((prev) => (prev + 1) % count);
        } else {
          setIndex((prev) => (prev - 1 + count) % count);
        }
      }
    }
    touchStartX.current = null;
    setIsPaused(false);
  };

  return (
    <div
      className="relative w-full h-full flex items-center justify-center select-none overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <img
        src={safeImages[index]}
        alt={`${alt} (${index + 1}/${count})`}
        onClick={onImageClick}
        className={`w-full h-full object-contain drop-shadow-[0_12px_16px_rgba(0,0,0,0.13)] transition-all duration-300 ${
          onImageClick ? "cursor-pointer" : ""
        } ${isMuted ? "opacity-55 grayscale-[35%]" : "group-hover:scale-105"}`}
      />

      {/* Desktop / System Arrow Buttons */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            className={`hidden md:flex items-center justify-center absolute left-1.5 top-1/2 -translate-y-1/2 rounded-full bg-white/90 hover:bg-white border border-zinc-200 text-zinc-700 hover:text-brand-red shadow-sm transition-opacity z-10 ${
              compact
                ? "w-6 h-6"
                : "w-7 h-7 opacity-0 group-hover:opacity-100"
            }`}
            aria-label="Previous image"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={goNext}
            className={`hidden md:flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-white/90 hover:bg-white border border-zinc-200 text-zinc-700 hover:text-brand-red shadow-sm transition-opacity z-10 ${
              compact
                ? "w-6 h-6"
                : "w-7 h-7 opacity-0 group-hover:opacity-100"
            }`}
            aria-label="Next image"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}

      {/* Dot Indicators */}
      {count > 1 && (
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex items-center gap-1 z-10 bg-white/80 backdrop-blur-[2px] px-1.5 py-0.5 rounded-full">
          {safeImages.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIndex(i);
              }}
              aria-label={`View image ${i + 1}`}
              className={`rounded-full transition-all ${
                i === index
                  ? "w-3 h-1.5 bg-brand-red"
                  : "w-1.5 h-1.5 bg-zinc-300 hover:bg-zinc-400"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
