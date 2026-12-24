"use client";

import React from "react";
import { Megaphone } from "lucide-react";
import { useSiteData } from "@/context/SiteDataContext";

export default function RunningAnnouncement() {
  const { announcement } = useSiteData();

  if (!announcement.enabled || !announcement.text.trim()) {
    return null;
  }

  const repeatedText = `${announcement.text.trim()}     •     ${announcement.text.trim()}     •     ${announcement.text.trim()}`;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-0 right-0 bottom-0 z-40 bg-brand-ink text-white border-t-2 border-brand-red shadow-[0_-4px_16px_rgba(0,0,0,0.18)]"
    >
      <div className="flex items-center overflow-hidden h-8 sm:h-9">
        {/* Static Left Badge */}
        <div className="shrink-0 bg-brand-red px-2.5 sm:px-3.5 h-full inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider z-10">
          <Megaphone className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Notice</span>
        </div>

        {/* Continuous Right-to-Left Marquee */}
        <div className="flex-1 overflow-hidden relative whitespace-nowrap group">
          <div className="animate-marquee inline-flex items-center gap-10 group-hover:[animation-play-state:paused] text-xs sm:text-[13px] font-semibold tracking-wide text-zinc-100">
            <span>{repeatedText}</span>
            <span aria-hidden="true">{repeatedText}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
