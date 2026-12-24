import React from "react";
import Link from "next/link";
import { Phone, Mail, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 bg-brand-red text-white rounded-t-3xl sm:rounded-t-[2.5rem] overflow-hidden shadow-[0_-10px_40px_-15px_rgba(211,18,42,0.35)]">
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 pt-12 sm:pt-14 pb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10">
          {/* Brand Summary */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <div className="bg-white rounded-full p-1.5 shadow-sm shrink-0 overflow-hidden">
                <img
                  src="/images/rk-shoes-logo.png"
                  alt="RK Shoes Logo"
                  className="w-10 h-10 object-contain"
                />
              </div>
              <div>
                <span className="block font-extrabold text-xl tracking-tight text-white">
                  RK SHOES
                </span>
                <span className="block text-[11px] font-semibold uppercase tracking-widest text-red-100">
                  Serving Retail Partners Since 2016
                </span>
              </div>
            </div>
            <p className="text-sm text-red-100/95 max-w-md leading-relaxed">
              Authorized B2B wholesale distribution partner for{" "}
              <strong className="text-white">Walkaroo</strong>,{" "}
              <strong className="text-white">VKC</strong>, and{" "}
              <strong className="text-white">Paragon</strong>. Live stock
              availability and size-wise ordering for retail counters.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-white">
                Quick Links
              </h3>
              <span
                className="block mt-1.5 w-8 h-0.5 bg-white/85 rounded-full"
                aria-hidden="true"
              />
            </div>
            <ul className="space-y-2.5 text-sm font-medium text-white/90">
              <li>
                <Link href="/" className="hover:text-white hover:underline transition-colors">
                  Live Stock Catalog
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:text-white hover:underline transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-white hover:underline transition-colors"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Wholesale Desk */}
          <div className="space-y-3">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-white">
                Wholesale Desk
              </h3>
              <span
                className="block mt-1.5 w-8 h-0.5 bg-white/85 rounded-full"
                aria-hidden="true"
              />
            </div>
            <ul className="space-y-2.5 text-sm text-red-50">
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-white shrink-0" />
                <span>08614056044 / 8247431170</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-white shrink-0" />
                <span className="break-all">rkshoecompanynlr.01@gmail.com</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-white shrink-0 mt-0.5" />
                <span>
                  17/56/1, Shop No 1, Yedlavari Street, Sivapriya Back Side,
                  Nellore, Andhra Pradesh
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider & Copyright */}
        <div className="pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-red-100">
          <p>
            © {new Date().getFullYear()} RK Shoe Company. All rights reserved.
          </p>
          <div className="flex items-center gap-3">
            <span>Partner Catalog &amp; Order Portal</span>
            <Link
              href="/admin"
              className="text-red-200/80 hover:text-white transition-colors"
              title="Staff Portal"
            >
              • Staff
            </Link>
          </div>
        </div>
      </div>

      {/* Full-Width Shiny Faded-Bottom Watermark */}
      <div
        aria-hidden="true"
        className="w-full px-2 sm:px-6 pb-2 sm:pb-4 overflow-hidden select-none text-center"
      >
        <span className="block font-display font-extrabold uppercase tracking-[0.04em] leading-[0.82] text-[18.5vw] sm:text-[15.5vw] whitespace-nowrap bg-gradient-to-b from-white/35 via-white/15 to-transparent bg-clip-text text-transparent">
          RK SHOES
        </span>
      </div>
    </footer>
  );
}
