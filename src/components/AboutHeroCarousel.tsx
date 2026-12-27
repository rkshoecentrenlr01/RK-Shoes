"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const ABOUT_SLIDES = [
  {
    src: "/images/about-1.png",
    alt: "RK Shoes leadership and brand partners",
    caption: "Leadership & Brand Network",
    // Medium crimson card centered-right to frame the 3 partners cleanly
    bgClass: "right-4 sm:right-6 bottom-0 w-[72%] h-[78%]",
    imgClass: "h-[92%] w-auto object-contain object-bottom",
    maskStop: "80%",
  },
  {
    src: "/images/about-2.png",
    alt: "RK Shoes Walkaroo partner meet",
    caption: "Authorized Walkaroo Partner Meet",
    // Classic Emergere-style offset vertical crimson card for the 2-person handshake
    bgClass: "right-5 sm:right-10 bottom-0 w-[56%] h-[86%]",
    imgClass: "h-[96%] w-auto object-contain object-bottom",
    maskStop: "80%",
  },
  {
    src: "/images/about-3.png",
    alt: "RK Shoes team and distribution partners",
    caption: "Our Distribution Team",
    // Wide crimson card spanning behind all 5 team members
    bgClass: "left-1/2 -translate-x-1/2 bottom-0 w-[94%] h-[76%]",
    imgClass: "h-[90%] w-auto object-contain object-bottom translate-y-2",
    maskStop: "72%",
  },
  {
    src: "/images/about-4.png",
    alt: "RK Shoe Company Walk Infinite 2026 appreciation award",
    caption: "Walk Infinite 2026 Award",
    // Tall centered crimson card tailored for the solo vertical award portrait
    bgClass: "left-1/2 -translate-x-1/2 bottom-0 w-[56%] sm:w-[50%] h-[88%]",
    imgClass: "h-[98%] w-auto object-contain object-bottom",
    maskStop: "82%",
  },
];

export default function AboutHeroCarousel() {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = ABOUT_SLIDES.length;

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 2800);
    return () => clearInterval(timer);
  }, [count, isPaused]);

  const goPrev = () => setIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setIndex((prev) => (prev + 1) % count);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const diff = touchStartX.current - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 30) {
        if (diff > 0) goNext();
        else goPrev();
      }
    }
    touchStartX.current = null;
    setIsPaused(false);
  };

  return (
    <div
      className="group relative mx-auto w-full max-w-[22rem] sm:max-w-[30rem] h-[22rem] sm:h-[26rem] flex items-end justify-center select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Sliding Track: Each slide owns its own tailored Crimson Backdrop + PNG Cutout */}
      <div className="relative z-10 w-full h-full overflow-hidden">
        <div
          className="flex h-full w-full transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {ABOUT_SLIDES.map((slide, i) => (
            <div
              key={slide.src}
              className="relative w-full h-full shrink-0 flex items-end justify-center px-2"
            >
              {/* Per-Slide Crimson Structural Card (Slides along with the image) */}
              <div
                aria-hidden="true"
                className={`absolute rounded-2xl bg-gradient-to-br from-brand-red via-[#B80F24] to-[#7F0917] shadow-2xl shadow-brand-red/25 transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.02] overflow-hidden ${slide.bgClass}`}
                style={{
                  maskImage:
                    "linear-gradient(to bottom, #000000 72%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, #000000 72%, transparent 100%)",
                }}
              >
                <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full border-[14px] border-white/15" />
                <div className="absolute -left-6 bottom-12 w-28 h-28 rounded-full bg-white/10" />
              </div>

              {/* Foreground Transparent PNG Cutout with Bottom Fade */}
              <div
                className="relative z-10 w-full h-full flex items-end justify-center"
                style={{
                  maskImage: `linear-gradient(to bottom, #000000 ${slide.maskStop}, transparent 100%)`,
                  WebkitMaskImage: `linear-gradient(to bottom, #000000 ${slide.maskStop}, transparent 100%)`,
                }}
              >
                <img
                  src={slide.src}
                  alt={slide.alt}
                  loading="eager"
                  decoding="async"
                  className={`${slide.imgClass} drop-shadow-2xl transition-transform duration-500 ease-out ${
                    i === index
                      ? "group-hover:-translate-y-1.5 group-hover:scale-[1.02]"
                      : ""
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floating Executive Pill */}
      <div className="animate-pill-float absolute right-1 sm:-right-3 bottom-[16%] sm:bottom-[22%] z-20 rounded-xl border border-red-200 bg-white/95 backdrop-blur-md px-3.5 py-2 shadow-lg shadow-brand-red/15 text-center transition-transform duration-300 group-hover:-translate-x-1">
        <span className="block text-xs font-extrabold text-brand-red tracking-tight">
          Trusted Since 2016
        </span>
        <span className="block text-[10px] font-bold text-brand-ink mt-0.5">
          {ABOUT_SLIDES[index].caption}
        </span>
      </div>

      {/* Desktop Arrow Controls */}
      <button
        type="button"
        onClick={goPrev}
        className="hidden md:flex items-center justify-center absolute left-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-zinc-200 text-brand-ink hover:text-brand-red shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
        aria-label="Previous photo"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={goNext}
        className="hidden md:flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-zinc-200 text-brand-ink hover:text-brand-red shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
        aria-label="Next photo"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* Bottom Dot Indicators */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-white/90 border border-zinc-200 px-2.5 py-1 rounded-full shadow-sm">
        {ABOUT_SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show photo ${i + 1}`}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === index
                ? "w-5 bg-brand-red"
                : "w-1.5 bg-zinc-300 hover:bg-zinc-400"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
