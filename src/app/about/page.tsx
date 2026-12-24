import React from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Clock,
  PackageCheck,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import AboutHeroCarousel from "@/components/AboutHeroCarousel";

const PILLARS = [
  {
    icon: PackageCheck,
    title: "Live Stock Visibility",
    desc: "Our admin team updates item availability daily so you only browse designs ready for dispatch.",
  },
  {
    icon: ShieldCheck,
    title: "Authorized Brand Supply",
    desc: "Genuine factory-packed cartons from Walkaroo, VKC, and Paragon with consistent quality.",
  },
  {
    icon: Clock,
    title: "Fast Godown Dispatch",
    desc: "Confirmed carton orders are picked, billed, and dispatched promptly to your transport.",
  },
];

const BRANDS = [
  {
    name: "Walkaroo",
    focus: "Sports Sandals, Lightweight Sneakers & Ortho Slides",
    detail:
      "High-demand everyday and youth footwear with strong retail counter movement.",
  },
  {
    name: "VKC (Pride & Lite)",
    focus: "EVA Clogs, PU Sandals & Women's Comfort Wedges",
    detail:
      "Trusted value-for-money comfort footwear across urban and semi-urban markets.",
  },
  {
    name: "Paragon",
    focus: "Classic Hawaii, Stimulus Trek & Max-Walk Series",
    detail:
      "Household daily-wear staple known for year-round volume and durability.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-white">
      {/* Hero Banner (Image Top on Mobile/Tablet, Right on Desktop) */}
      <section className="relative bg-gradient-to-b from-brand-red-light/60 via-white to-white border-b border-zinc-200">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="order-2 lg:order-1 lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-red-200 text-brand-red text-xs font-bold uppercase tracking-wider shadow-sm">
              <span className="w-2 h-2 rounded-full bg-brand-red animate-pulse" />
              Trusted Wholesale Partner Since 2016
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-brand-ink tracking-tight leading-[1.15]">
              A Decade of Footwear Distribution,{" "}
              <span className="text-brand-red">Since 2016.</span>
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-zinc-600 leading-relaxed max-w-xl">
              Established in <strong className="text-brand-ink">2016</strong>,{" "}
              <strong className="text-brand-ink">RK Shoes</strong> has been a
              trusted wholesale partner for retail footwear counters across{" "}
              <strong className="text-brand-ink">Walkaroo</strong>,{" "}
              <strong className="text-brand-ink">VKC</strong>, and{" "}
              <strong className="text-brand-ink">Paragon</strong>. Whether you
              are a long-standing partner or a growing retail store, our portal
              gives you instant live stock visibility and effortless size-wise
              ordering.
            </p>

            {/* Trust Strip for New & Existing Retailers */}
            <div className="grid grid-cols-3 gap-3 pt-1 max-w-md">
              <div className="p-2.5 rounded-xl bg-white border border-zinc-200 shadow-sm">
                <p className="text-base sm:text-lg font-extrabold text-brand-red">
                  Since 2016
                </p>
                <p className="text-[11px] text-zinc-500 font-medium">
                  10+ Yrs Legacy
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-zinc-200 shadow-sm">
                <p className="text-base sm:text-lg font-extrabold text-brand-ink">
                  3 Brands
                </p>
                <p className="text-[11px] text-zinc-500 font-medium">
                  Authorized Supply
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-zinc-200 shadow-sm">
                <p className="text-base sm:text-lg font-extrabold text-brand-ink">
                  Live Stock
                </p>
                <p className="text-[11px] text-zinc-500 font-medium">
                  Size-Wise Orders
                </p>
              </div>
            </div>

            <div className="pt-1 flex flex-wrap gap-3">
              <Link
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white font-bold text-sm shadow-sm transition-colors"
              >
                Browse Available Stock
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/contact"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-zinc-300 hover:border-brand-ink text-brand-ink font-bold text-sm transition-colors"
              >
                Partner With Us
              </Link>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-6">
            <AboutHeroCarousel />
          </div>
        </div>
      </section>

      {/* Why We Built This Portal */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-6 space-y-4 sm:space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-100 text-brand-ink text-xs font-bold uppercase tracking-wider">
            <Award className="w-3.5 h-3.5 text-brand-red" />
            Built for Ease of Access
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-ink">
            No More Waiting for Bulk WhatsApp Images
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            Sharing hundreds of product photos and availability updates on
            WhatsApp took time for both you and our dispatch team. Now, our
            admin updates stock status once—and you can immediately see what is
            in stock and place your carton order in minutes.
          </p>
          <ul className="space-y-2.5 pt-1">
            {[
              "Instant visibility into Walkaroo, VKC & Paragon available stock",
              "Clear SKU codes, size sets, colorways, and carton pack sizes",
              "Direct portal order submission or 1-click WhatsApp order summary",
            ].map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm font-medium text-brand-ink"
              >
                <CheckCircle2 className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 gap-4">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-5 rounded-2xl border border-zinc-200 bg-white shadow-sm flex items-start gap-4"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-red-light text-brand-red flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-brand-ink">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed mt-1">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Brand Partnerships */}
      <section className="bg-zinc-50 border-t border-zinc-200 py-10 sm:py-14">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
              Our Brands
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-brand-ink">
              Walkaroo, VKC &amp; Paragon Under One Roof
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {BRANDS.map((b) => (
              <div
                key={b.name}
                className="bg-white p-5 sm:p-6 rounded-2xl border border-zinc-200 space-y-3"
              >
                <span className="inline-block px-2.5 py-1 rounded bg-brand-red text-white text-xs font-extrabold uppercase tracking-wider">
                  {b.name}
                </span>
                <h3 className="font-bold text-base text-brand-ink">
                  {b.focus}
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  {b.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-brand-ink text-white">
            <div>
              <h3 className="text-lg font-bold">
                Ready to check today&apos;s available stock?
              </h3>
              <p className="text-xs text-zinc-300 mt-1">
                Browse live Walkaroo, VKC, and Paragon cartons and submit your
                order.
              </p>
            </div>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white text-sm font-bold transition-colors shrink-0"
            >
              Open Live Catalog <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
