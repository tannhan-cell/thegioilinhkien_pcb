import React, { useState, useEffect, lazy, Suspense } from "react";
import { StoreProvider, StoreStatus } from "./context/StoreContext";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { Navbar } from "./components/layout/Navbar";
import { Footer } from "./components/layout/Footer";
import { CartDrawer } from "./components/shop/CartDrawer";
import { OrderLookupModal } from "./components/pcb/OrderLookupModal";

// Public Pages
const HomePage = lazy(() =>
  import("./pages/HomePage").then((m) => ({ default: m.HomePage })),
);
const ProductsPage = lazy(() =>
  import("./pages/ProductsPage").then((m) => ({ default: m.ProductsPage })),
);
const ProductDetailPage = lazy(() =>
  import("./pages/ProductDetailPage").then((m) => ({
    default: m.ProductDetailPage,
  })),
);
const PCBServicesPage = lazy(() =>
  import("./pages/PCBServicesPage").then((m) => ({
    default: m.PCBServicesPage,
  })),
);
const PCBQuotePage = lazy(() =>
  import("./pages/PCBQuotePage").then((m) => ({ default: m.PCBQuotePage })),
);
const CartPage = lazy(() =>
  import("./pages/CartPage").then((m) => ({ default: m.CartPage })),
);
const CheckoutPage = lazy(() =>
  import("./pages/CheckoutPage").then((m) => ({ default: m.CheckoutPage })),
);
const OrderSuccessPage = lazy(() =>
  import("./pages/OrderSuccessPage").then((m) => ({
    default: m.OrderSuccessPage,
  })),
);
const OrderLookupPage = lazy(() =>
  import("./pages/OrderLookupPage").then((m) => ({
    default: m.OrderLookupPage,
  })),
);
const PolicyPage = lazy(() =>
  import("./pages/PolicyPage").then((m) => ({ default: m.PolicyPage })),
);
const TermsPage = lazy(() =>
  import("./pages/TermsPage").then((m) => ({ default: m.TermsPage })),
);
const PrivacyPage = lazy(() =>
  import("./pages/PrivacyPage").then((m) => ({ default: m.PrivacyPage })),
);
const SupportPage = lazy(() =>
  import("./pages/SupportPage").then((m) => ({ default: m.SupportPage })),
);
const ContactPage = lazy(() =>
  import("./pages/ContactPage").then((m) => ({ default: m.ContactPage })),
);

// Admin Pages (Bảo Mật: /admin270906)
import { AdminLayout } from "./components/layout/AdminLayout";
const AdminDashboardPage = lazy(() =>
  import("./pages/admin/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AdminProductsPage = lazy(() =>
  import("./pages/admin/AdminProductsPage").then((m) => ({
    default: m.AdminProductsPage,
  })),
);
const AdminPCBRequestsPage = lazy(() =>
  import("./pages/admin/AdminPCBRequestsPage").then((m) => ({
    default: m.AdminPCBRequestsPage,
  })),
);
const AdminOrdersPage = lazy(() =>
  import("./pages/admin/AdminOrdersPage").then((m) => ({
    default: m.AdminOrdersPage,
  })),
);
const AdminSettingsPage = lazy(() =>
  import("./pages/admin/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  })),
);

function AppContent() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin270906");
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  useEffect(() => {
    try {
      [
        "tglk_auth_user_v1",
        "tglk_master_admin_v1",
        "tglk_admin_session_v1",
        "pcb_quote_customer_profile_v3",
      ].forEach((key) => localStorage.removeItem(key));
    } catch {}
  }, []);
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute(
        "content",
        isAdminRoute || /order-|checkout|cart/.test(location.pathname)
          ? "noindex, nofollow"
          : "index, follow",
      );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f8]">
      {!isAdminRoute && <Navbar onOpenLookup={() => setIsLookupOpen(true)} />}
      {!isAdminRoute && <StoreStatus />}

      <div className="flex-1">
        <Suspense
          fallback={
            <div className="site-container py-20 text-center text-sm text-slate-400">
              Đang tải trang…
            </div>
          }
        >
          <Routes>
            {/* Public Store & PCB Routes */}
            <Route
              path="/"
              element={<HomePage onOpenLookup={() => setIsLookupOpen(true)} />}
            />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/pcb-services" element={<PCBServicesPage />} />

            {/* Dual PCB Fabrication & Assembly Routes */}
            <Route path="/pcb-quote" element={<PCBQuotePage />} />
            <Route path="/pcb-assembly" element={<PCBQuotePage />} />

            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-success/:code" element={<OrderSuccessPage />} />
            <Route path="/order-lookup" element={<OrderLookupPage />} />
            <Route path="/policy" element={<PolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/contact" element={<ContactPage />} />

            {/* CHE GIẤU HOÀN TOÀN /admin -> Tự động chuyển về trang chủ */}
            <Route path="/admin" element={<Navigate to="/" replace />} />
            <Route path="/admin/*" element={<Navigate to="/" replace />} />

            {/* ADMIN PORTAL BẢO MẬT: /admin270906 */}
            <Route
              path="/admin270906"
              element={
                <AdminLayout>
                  <AdminDashboardPage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin270906/products"
              element={
                <AdminLayout>
                  <AdminProductsPage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin270906/pcb-requests"
              element={
                <AdminLayout>
                  <AdminPCBRequestsPage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin270906/orders"
              element={
                <AdminLayout>
                  <AdminOrdersPage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin270906/settings"
              element={
                <AdminLayout>
                  <AdminSettingsPage />
                </AdminLayout>
              }
            />

            {/* Fallback */}
            <Route
              path="*"
              element={
                <div className="site-container py-24 text-center">
                  <h1 className="text-3xl font-bold">Không tìm thấy trang</h1>
                  <p className="mt-4 text-slate-500">
                    Đường dẫn có thể đã thay đổi.
                  </p>
                  <a href="/" className="btn-primary mt-6">
                    Về trang chủ
                  </a>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </div>

      {!isAdminRoute && <Footer />}

      {/* Global Slide-Over Cart Drawer */}
      <CartDrawer />

      {/* Global Lookup Modal */}
      <OrderLookupModal
        isOpen={isLookupOpen}
        onClose={() => setIsLookupOpen(false)}
      />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <CartProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </CartProvider>
      </StoreProvider>
    </AuthProvider>
  );
}

export default App;
