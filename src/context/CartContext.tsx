import React, { createContext, useContext, useState, useEffect } from "react";
import { Product, CartItem } from "../lib/types";
import { useStore } from "./StoreContext";
interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  subtotal: number;
  itemCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  notice: string;
}
const Context = createContext<CartContextType | undefined>(undefined);
const KEY = "tglk_cart_items_v1";
function readCart(raw: string | null): CartItem[] {
  try {
    const value = JSON.parse(raw || "[]");
    return Array.isArray(value)
      ? value
          .filter(
            (i) =>
              i?.product?.id &&
              typeof i.product.price === "number" &&
              Number.isSafeInteger(i.quantity) &&
              i.quantity > 0,
          )
          .slice(0, 100)
      : [];
  } catch {
    return [];
  }
}
export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { products, loading, error } = useStore();
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return readCart(localStorage.getItem(KEY));
    } catch {
      return [];
    }
  });
  const [notice, setNotice] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(cart));
    } catch {}
  }, [cart]);
  useEffect(() => {
    const receive = (e: StorageEvent) => {
      if (e.key === KEY) setCart(readCart(e.newValue));
    };
    window.addEventListener("storage", receive);
    return () => window.removeEventListener("storage", receive);
  }, []);
  useEffect(() => {
    if (loading || error) return;
    setCart((current) => {
      const next = current.flatMap((item) => {
        const p = products.find((p) => p.id === item.product.id && p.stock > 0);
        return p
          ? [{ product: p, quantity: Math.min(item.quantity, p.stock) }]
          : [];
      });
      return JSON.stringify(next) === JSON.stringify(current) ? current : next;
    });
  }, [products, loading, error]);
  const addToCart = (product: Product, quantity = 1) => {
    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      product.stock < 1 ||
      product.status !== "active"
    )
      return;
    setNotice("Số lượng trong giỏ được giới hạn theo tồn kho.");
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      const desired = (existing?.quantity || 0) + quantity;
      const actual = Math.min(desired, product.stock);
      return existing
        ? prev.map((i) =>
            i.product.id === product.id ? { product, quantity: actual } : i,
          )
        : [...prev, { product, quantity: actual }];
    });
    setIsCartOpen(true);
  };
  const removeFromCart = (id: string) =>
    setCart((prev) => prev.filter((i) => i.product.id !== id));
  const updateQuantity = (id: string, quantity: number) => {
    if (!Number.isSafeInteger(quantity)) return;
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === id
          ? { ...i, quantity: Math.min(quantity, i.product.stock) }
          : i,
      ),
    );
  };
  return (
    <Context.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart: () => setCart([]),
        subtotal: cart.reduce((n, i) => n + i.product.price * i.quantity, 0),
        itemCount: cart.reduce((n, i) => n + i.quantity, 0),
        isCartOpen,
        setIsCartOpen,
        notice,
      }}
    >
      {children}
    </Context.Provider>
  );
};
export const useCart = () => {
  const c = useContext(Context);
  if (!c) throw new Error("Thiếu CartProvider");
  return c;
};
