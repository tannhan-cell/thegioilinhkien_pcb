import React from "react";
import { OrderLookupForm } from "../components/shop/OrderLookupForm";
export const OrderLookupPage: React.FC = () => (
  <main className="mx-auto max-w-xl px-4 py-12 sm:py-16">
    <span className="eyebrow text-blue-600">ĐỒNG HÀNH CÙNG ĐƠN HÀNG</span>
    <h1 className="mb-4 mt-3 text-3xl font-bold tracking-tight">
      Tra cứu đơn hàng
    </h1>
    <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <OrderLookupForm />
    </div>
  </main>
);
