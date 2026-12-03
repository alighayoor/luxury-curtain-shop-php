import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { LoadingFallback } from "../components/common/LoadingFallback";
import HomeRoute from "../routes/HomeRoute";

const StoreRoute = lazy(() => import("../routes/StoreRoute"));
const ProductRoute = lazy(() => import("../routes/ProductRoute"));
const CartRoute = lazy(() => import("../routes/CartRoute"));
const CheckoutRoute = lazy(() => import("../routes/CheckoutRoute"));
const PaymentGatewayRoute = lazy(() => import("../routes/PaymentGatewayRoute"));
const PaymentCallbackRoute = lazy(() => import("../routes/PaymentCallbackRoute"));
const OrderConfirmedRoute = lazy(() => import("../routes/OrderConfirmedRoute"));
const AdminPaymentRoute = lazy(() => import("../routes/AdminPaymentRoute"));
const AdminTrustRoute = lazy(() => import("../routes/AdminTrustRoute"));
const AdminAccountingRoute = lazy(() => import("../routes/AdminAccountingRoute"));
const AdminCampaignRoute = lazy(() => import("../routes/AdminCampaignRoute"));
const LoginRoute = lazy(() => import("../routes/LoginRoute"));
const RegisterRoute = lazy(() => import("../routes/RegisterRoute"));
const AccountRoute = lazy(() => import("../routes/AccountRoute"));
const AdminLoginRoute = lazy(() => import("../routes/AdminLoginRoute"));
const AdminDashboardRoute = lazy(() => import("../routes/AdminDashboardRoute"));
const NotFoundRoute = lazy(() => import("../routes/NotFoundRoute"));

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomeRoute />} />
            <Route path="/store" element={<StoreRoute />} />
            <Route path="/store/curtain/:id" element={<ProductRoute />} />
            <Route path="/cart" element={<CartRoute />} />
            <Route path="/checkout" element={<CheckoutRoute />} />
            <Route path="/payment/sandbox" element={<PaymentGatewayRoute />} />
            <Route path="/payment/callback" element={<PaymentCallbackRoute />} />
            <Route path="/order/confirmed" element={<OrderConfirmedRoute />} />
            <Route path="/login" element={<LoginRoute />} />
            <Route path="/register" element={<RegisterRoute />} />
            <Route path="/account" element={<AccountRoute />} />
            <Route path="/admin/login" element={<AdminLoginRoute />} />
            <Route path="/admin" element={<AdminDashboardRoute />} />
            <Route path="/admin/payment" element={<AdminPaymentRoute />} />
            <Route path="/admin/trust" element={<AdminTrustRoute />} />
            <Route path="/admin/accounting" element={<AdminAccountingRoute />} />
            <Route path="/admin/campaigns" element={<AdminCampaignRoute />} />
            <Route path="*" element={<NotFoundRoute />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
