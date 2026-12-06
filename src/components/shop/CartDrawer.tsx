import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useStore } from "../../context/StoreContext";
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
export const CartDrawer: React.FC = () => {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    subtotal,
    isCartOpen,
    setIsCartOpen,
    notice,
  } = useCart();
  const { settings } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!isCartOpen) return;
    const el = ref.current!;
    el.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, [isCartOpen]);
  if (!isCartOpen) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby="cart-title"
      onCancel={(e) => {
        e.preventDefault();
        setIsCartOpen(false);
      }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-md border-0 bg-white p-0 shadow-2xl backdrop:bg-slate-950/50"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <h2 id="cart-title" className="flex items-center gap-2 font-bold">
            <ShoppingBag size={20} />
            Giỏ Hàng Của Bạn ({cart.length})
          </h2>
          <button
            aria-label="Đóng giỏ hàng"
            className="rounded-xl p-2 hover:bg-slate-50"
            onClick={() => setIsCartOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        {notice && (
          <p
            role="status"
            className="bg-blue-50 px-5 py-3 text-xs text-blue-700"
          >
            {notice}
          </p>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {!cart.length ? (
            <div className="py-16 text-center text-sm text-slate-400">
              <ShoppingBag className="mx-auto mb-4" size={35} />
              Giỏ hàng đang trống.
              <Link
                to="/products"
                onClick={() => setIsCartOpen(false)}
                className="mt-5 block font-semibold text-blue-600"
              >
                Khám phá linh kiện →
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <article
                key={item.product.id}
                className="flex gap-4 border-b border-slate-100 py-5"
              >
                <img
                  src={item.product.thumbnail || "/product-placeholder.svg"}
                  alt=""
                  className="h-20 w-20 shrink-0 rounded-xl bg-slate-50 object-contain"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={"/products/" + item.product.slug}
                    onClick={() => setIsCartOpen(false)}
                    className="line-clamp-2 text-sm font-medium leading-6"
                  >
                    {item.product.name}
                  </Link>
                  <p className="mt-2 text-sm font-bold text-blue-700">
                    {item.product.price.toLocaleString("vi-VN")} ₫
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center rounded-lg border border-slate-200">
                      <button
                        aria-label={"Giảm số lượng " + item.product.name}
                        className="p-2"
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity - 1)
                        }
                      >
                        <Minus size={13} />
                      </button>
                      <span className="px-2 text-xs">{item.quantity}</span>
                      <button
                        disabled={item.quantity >= item.product.stock}
                        aria-label={"Tăng số lượng " + item.product.name}
                        className="p-2"
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity + 1)
                        }
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <button
                      aria-label={"Xóa " + item.product.name}
                      onClick={() => removeFromCart(item.product.id)}
                      className="p-2 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
        {cart.length > 0 && (
          <div className="space-y-4 border-t border-slate-100 bg-slate-50 p-5">
            <div className="flex justify-between text-sm">
              <span>Tạm tính</span>
              <strong className="text-blue-700">
                {subtotal.toLocaleString("vi-VN")} ₫
              </strong>
            </div>
            <p className="text-xs leading-6 text-slate-400">
              Phí giao hàng hiển thị tại bước thanh toán. Miễn phí từ{" "}
              {settings.freeShippingThreshold.toLocaleString("vi-VN")} ₫.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="btn-secondary"
              >
                Xem giỏ hàng
              </Link>
              <Link
                to="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="btn-primary"
              >
                Thanh toán
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
};
