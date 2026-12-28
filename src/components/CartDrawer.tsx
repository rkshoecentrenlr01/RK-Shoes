"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Trash2,
  ShoppingBag,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { sumSizeQuantities } from "@/lib/sizes";
import { submitOrder } from "@/services/orderService";

export default function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    clearCart,
    totalItemsCount,
    totalPairs,
  } = useStore();

  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [deliveryPartner, setDeliveryPartner] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (!showToast) return;
    const timer = setTimeout(() => setShowToast(false), 4500);
    return () => clearTimeout(timer);
  }, [showToast]);

  if (!isCartOpen && !showToast) return null;

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  const PHONE_REGEX = /^[6-9]\d{9}$/;

  const validateField = (name: string, value: string): string => {
    const trimmed = value.trim();
    if (name === "shopName") {
      return trimmed ? "" : "Shop / Firm Name is mandatory.";
    }
    if (name === "email") {
      if (!trimmed) return "";
      if (!EMAIL_REGEX.test(trimmed)) {
        return "Please enter a valid email address with a domain (e.g. shop@gmail.com).";
      }
      return "";
    }
    if (name === "phone") {
      const digits = value.replace(/\D/g, "");
      if (!digits) return "Mobile Number is mandatory.";
      if (!PHONE_REGEX.test(digits)) {
        return "Please enter a valid 10-digit Indian mobile number.";
      }
      return "";
    }
    if (name === "city") {
      return trimmed ? "" : "City / Town is mandatory.";
    }
    return "";
  };

  const clearFieldError = (name: string) => {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleDirectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    const errors: Record<string, string> = {
      shopName: validateField("shopName", shopName),
      email: validateField("email", email),
      phone: validateField("phone", phone),
      city: validateField("city", city),
    };
    const filteredErrors = Object.fromEntries(
      Object.entries(errors).filter(([, msg]) => msg)
    );

    if (Object.keys(filteredErrors).length > 0) {
      setFieldErrors(filteredErrors);
      setSubmitError("Please fix the highlighted fields above.");
      return;
    }

    const trimmedEmail = email.trim();
    const phoneDigits = phone.replace(/\D/g, "");

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const items = cart.map((item) => ({
        sku: item.product.sku,
        name: item.product.name,
        brand: item.product.brand,
        selectedColor: item.selectedColor,
        sizeQuantities: item.sizeQuantities,
        totalPairs: sumSizeQuantities(item.sizeQuantities),
      }));

      await submitOrder({
        shopName: shopName.trim(),
        email: trimmedEmail,
        phone: phoneDigits,
        city: city.trim(),
        notes: deliveryPartner.trim()
          ? `Preferred Logistics: ${deliveryPartner.trim()}`
          : undefined,
        items,
      });

      clearCart();
      setOrderConfirmed(true);
      setShowToast(true);
      setShopName("");
      setEmail("");
      setPhone("");
      setCity("");
      setDeliveryPartner("");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit order."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Order Confirmed Toast Notification */}
      {showToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 left-4 sm:left-auto z-[70] max-w-sm bg-emerald-600 text-white rounded-2xl shadow-xl border border-emerald-500 px-4 py-3 flex items-center gap-3"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 text-white" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wider">
              Order Confirmed
            </p>
            <p className="text-xs text-emerald-50 truncate">
              Your order has been sent to our dispatch desk.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowToast(false)}
            className="p-1 rounded-lg hover:bg-emerald-700/60 shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
        onClick={() => {
          setOrderConfirmed(false);
          setIsCartOpen(false);
        }}
      />

      {/* Drawer Panel */}
      <aside className="relative w-full sm:max-w-md bg-white h-full shadow-2xl flex flex-col z-10">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-red-light text-brand-red flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-brand-ink">Order Cart</h2>
              <p className="text-xs text-zinc-500">
                {totalItemsCount} item{totalItemsCount === 1 ? "" : "s"} •{" "}
                {totalPairs} total pairs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setOrderConfirmed(false);
              setIsCartOpen(false);
            }}
            className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-brand-ink transition-colors"
            aria-label="Close Cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
          {orderConfirmed ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-xl font-bold text-brand-ink">
                Order Confirmed!
              </h3>
              <p className="text-sm text-zinc-600 max-w-xs mx-auto">
                Thank you! Your order has been sent to our dispatch desk. A
                confirmation email has been sent to your inbox.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOrderConfirmed(false);
                  setIsCartOpen(false);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-red-dark transition-colors"
              >
                Continue Browsing <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-semibold text-brand-ink">
                Your order cart is empty
              </p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                Click &quot;Add to Cart&quot; on any available Walkaroo, VKC, or
                Paragon item to pick sizes and pair quantities.
              </p>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div className="space-y-3">
                {cart.map((item) => {
                  const pairs = sumSizeQuantities(item.sizeQuantities);
                  const sizeEntries = Object.entries(
                    item.sizeQuantities
                  ).filter(([, qty]) => qty > 0);

                  return (
                    <div
                      key={`${item.product.id}-${item.selectedColor}`}
                      className="p-3.5 rounded-xl border border-zinc-200 bg-white flex gap-3"
                    >
                      <img
                        src={
                          item.product.images[0] || "/images/prod-sandal.jpg"
                        }
                        alt={item.product.name}
                        className="w-16 h-16 rounded-lg object-contain bg-zinc-50 border border-zinc-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-red">
                              {item.product.brand} • {item.product.sku}
                            </span>
                            <h4 className="text-sm font-semibold text-brand-ink line-clamp-1">
                              {item.product.name}
                            </h4>
                            <p className="text-xs text-zinc-500 truncate">
                              Color: {item.selectedColor}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              removeFromCart(
                                item.product.id,
                                item.selectedColor
                              )
                            }
                            className="text-zinc-400 hover:text-brand-red p-1 shrink-0"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Per-Size Breakdown */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {sizeEntries.map(([sz, qty]) => (
                            <span
                              key={sz}
                              className="px-2 py-0.5 rounded-md bg-zinc-100 text-[11px] font-semibold text-brand-ink"
                            >
                              {sz}: <strong>{qty}</strong>
                            </span>
                          ))}
                        </div>

                        <div className="mt-2 flex items-center justify-end">
                          <span className="text-xs font-extrabold text-brand-red">
                            {pairs} pair{pairs === 1 ? "" : "s"} total
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Partner Details */}
              <div className="pt-2 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Your Shop Details *
                </p>

                <div>
                  <input
                    type="text"
                    maxLength={100}
                    form="direct-order-form"
                    placeholder="Shop / Firm Name *"
                    value={shopName}
                    onChange={(e) => {
                      setShopName(e.target.value);
                      clearFieldError("shopName");
                    }}
                    onBlur={() =>
                      setFieldErrors((prev) => ({
                        ...prev,
                        shopName: validateField("shopName", shopName),
                      }))
                    }
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none transition-colors ${
                      fieldErrors.shopName
                        ? "border-brand-red bg-red-50/40 focus:border-brand-red"
                        : "border-zinc-200 focus:border-brand-red"
                    }`}
                  />
                  {fieldErrors.shopName && (
                    <p className="mt-1 text-[11px] font-semibold text-brand-red">
                      {fieldErrors.shopName}
                    </p>
                  )}
                </div>

                <div>
                  <input
                    type="email"
                    maxLength={120}
                    form="direct-order-form"
                    placeholder="Email ID (Optional, e.g. shop@gmail.com)"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError("email");
                    }}
                    onBlur={() =>
                      setFieldErrors((prev) => ({
                        ...prev,
                        email: validateField("email", email),
                      }))
                    }
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none transition-colors ${
                      fieldErrors.email
                        ? "border-brand-red bg-red-50/40 focus:border-brand-red"
                        : "border-zinc-200 focus:border-brand-red"
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-[11px] font-semibold text-brand-red">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      form="direct-order-form"
                      placeholder="10-digit Mobile *"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                        clearFieldError("phone");
                      }}
                      onBlur={() =>
                        setFieldErrors((prev) => ({
                          ...prev,
                          phone: validateField("phone", phone),
                        }))
                      }
                      className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none transition-colors ${
                        fieldErrors.phone
                          ? "border-brand-red bg-red-50/40 focus:border-brand-red"
                          : "border-zinc-200 focus:border-brand-red"
                      }`}
                    />
                    {fieldErrors.phone && (
                      <p className="mt-1 text-[11px] font-semibold text-brand-red">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <input
                      type="text"
                      maxLength={60}
                      form="direct-order-form"
                      placeholder="City / Town *"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        clearFieldError("city");
                      }}
                      onBlur={() =>
                        setFieldErrors((prev) => ({
                          ...prev,
                          city: validateField("city", city),
                        }))
                      }
                      className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none transition-colors ${
                        fieldErrors.city
                          ? "border-brand-red bg-red-50/40 focus:border-brand-red"
                          : "border-zinc-200 focus:border-brand-red"
                      }`}
                    />
                    {fieldErrors.city && (
                      <p className="mt-1 text-[11px] font-semibold text-brand-red">
                        {fieldErrors.city}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    maxLength={100}
                    form="direct-order-form"
                    placeholder="Preferred Delivery Partner / Logistics (Optional)"
                    value={deliveryPartner}
                    onChange={(e) => setDeliveryPartner(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-zinc-200 focus:outline-none focus:border-brand-red transition-colors"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Totals & Checkout */}
        {cart.length > 0 && !orderConfirmed && (
          <form
            id="direct-order-form"
            noValidate
            onSubmit={handleDirectSubmit}
            className="border-t border-zinc-200 bg-zinc-50 px-4 sm:px-6 py-4 space-y-3"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-zinc-600">
                Total Order Pairs
              </span>
              <span className="font-extrabold text-brand-ink">
                {totalPairs} pairs ({totalItemsCount} item
                {totalItemsCount === 1 ? "" : "s"})
              </span>
            </div>

            {submitError && (
              <div className="p-2.5 rounded-lg bg-brand-red-light border border-red-200 text-brand-red text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting Order...
                </>
              ) : (
                "Submit Order to Dispatch"
              )}
            </button>
          </form>
        )}
      </aside>
        </div>
      )}
    </>
  );
}
