"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { sumSizeQuantities } from "@/lib/sizes";
import { CartItem, Product } from "@/types/catalog";

interface StoreContextValue {
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (
    product: Product,
    selectedColor: string,
    sizeQuantities: Record<string, number>
  ) => void;
  addMultiColorToCart: (
    product: Product,
    colorSizeMap: Record<string, Record<string, number>>
  ) => void;
  removeFromCart: (productId: string, selectedColor: string) => void;
  clearCart: () => void;
  totalItemsCount: number;
  totalPairs: number;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "rk_shoes_cart_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart, hydrated]);

  const mergeColorIntoCart = (
    prev: CartItem[],
    product: Product,
    selectedColor: string,
    sizeQuantities: Record<string, number>
  ): CartItem[] => {
    const cleanQuantities: Record<string, number> = {};
    Object.entries(sizeQuantities).forEach(([sz, qty]) => {
      if (qty > 0) cleanQuantities[sz] = qty;
    });
    if (Object.keys(cleanQuantities).length === 0) return prev;

    const color = selectedColor || product.colors[0] || "Standard";
    const existingIndex = prev.findIndex(
      (item) => item.product.id === product.id && item.selectedColor === color
    );
    if (existingIndex > -1) {
      const next = [...prev];
      const merged: Record<string, number> = {
        ...next[existingIndex].sizeQuantities,
      };
      Object.entries(cleanQuantities).forEach(([sz, qty]) => {
        merged[sz] = (merged[sz] || 0) + qty;
      });
      next[existingIndex] = {
        ...next[existingIndex],
        sizeQuantities: merged,
      };
      return next;
    }
    return [
      ...prev,
      { product, selectedColor: color, sizeQuantities: cleanQuantities },
    ];
  };

  const addToCart = (
    product: Product,
    selectedColor: string,
    sizeQuantities: Record<string, number>
  ) => {
    setCart((prev) =>
      mergeColorIntoCart(prev, product, selectedColor, sizeQuantities)
    );
  };

  const addMultiColorToCart = (
    product: Product,
    colorSizeMap: Record<string, Record<string, number>>
  ) => {
    setCart((prev) => {
      let next = prev;
      Object.entries(colorSizeMap).forEach(([color, sizeQuantities]) => {
        next = mergeColorIntoCart(next, product, color, sizeQuantities);
      });
      return next;
    });
  };

  const removeFromCart = (productId: string, selectedColor: string) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(item.product.id === productId && item.selectedColor === selectedColor)
      )
    );
  };

  const clearCart = () => setCart([]);

  const { totalItemsCount, totalPairs } = useMemo(() => {
    return cart.reduce(
      (acc, item) => {
        acc.totalItemsCount += 1;
        acc.totalPairs += sumSizeQuantities(item.sizeQuantities);
        return acc;
      },
      { totalItemsCount: 0, totalPairs: 0 }
    );
  }, [cart]);

  return (
    <StoreContext.Provider
      value={{
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        addMultiColorToCart,
        removeFromCart,
        clearCart,
        totalItemsCount,
        totalPairs,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
