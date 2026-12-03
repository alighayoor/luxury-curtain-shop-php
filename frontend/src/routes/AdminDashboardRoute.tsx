import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Glass } from "glisse";
import { isAdminAuthenticated, logoutAdmin } from "../lib/admin-auth";
import {
  getAccountSnapshot,
  shippingMethodLabel,
  updatePurchaseStatus,
} from "../lib/account-storage";
import { formatPersianDate } from "../lib/persian-date";
import { Price } from "../components/common/Price";
import { demoCurtainSummaries } from "../data/demo-catalog";
import AdminPaymentRoute from "./AdminPaymentRoute";
import AdminSmsRoute from "./AdminSmsRoute";
import AdminTrustRoute from "./AdminTrustRoute";
import AdminAccountingRoute from "./AdminAccountingRoute";
import AdminCampaignRoute from "./AdminCampaignRoute";
import { FinanceReminderBell } from "../components/finance/FinanceReminderBell";
import { strings } from "../strings";
import type { PurchaseStatus } from "../types/account";
import type { CurtainType } from "../types/curtain";

const tabs = [
  ["overview", strings.adminOverview],
  ["accounting", strings.adminAccounting],
  ["orders", strings.adminOrders],
  ["users", strings.adminUsers],
  ["products", strings.adminProducts],
  ["campaigns", strings.adminCampaigns],
  ["shipping", strings.adminShipping],
  ["payment", strings.adminPaymentSettings],
  ["sms", strings.adminSmsSettings],
  ["trust", strings.adminTrustSettings],
] as const;

function curtainTypeLabel(type: CurtainType): string {
  return {
    punch: "پرده پانچ",
    zebra: "پرده زبرا",
    roman: "پرده رومن",
    roller: "شید رول",
    double: "پرده دبل شید",
    sheer: "پرده حریر مینیمال",
  }[type];
}

function statusLabel(status: PurchaseStatus): string {
  return {
    pending_payment: strings.orderStatusPending,
    paid: strings.orderStatusPaid,
    failed: strings.orderStatusFailed,
    processing: strings.orderStatusProcessing,
    shipped: strings.orderStatusShipped,
    delivered: strings.orderStatusDelivered,
  }[status];
}

export default function AdminDashboardRoute() {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(() => isAdminAuthenticated());
  const [tab, setTab] = useState<string>("overview");
  const [revision, setRevision] = useState(0);
  const snapshot = useMemo(() => getAccountSnapshot(), [revision]);

  useEffect(() => {
    if (!isAdminAuthenticated()) {
      navigate("/admin/login?next=/admin", { replace: true });
      return;
    }
    setAuthenticated(true);
  }, [navigate]);

  if (!authenticated) return null;

  const totalSales = snapshot.purchases.reduce((total, purchase) => total + purchase.total_toman, 0);
  const pendingOrders = snapshot.purchases.filter((purchase) => purchase.status === "pending_payment").length;

  const handleStatusChange = (orderId: string, status: PurchaseStatus) => {
    updatePurchaseStatus(orderId, status);
    setRevision((current) => current + 1);
  };

  return (
    <div className="commerce-page admin-dashboard">
      <header className="page-heading account-heading">
        <div>
          <p className="eyebrow">{strings.adminDashboard}</p>
          <h1>{strings.adminDashboard}</h1>
          <p>{strings.adminLoginIntro}</p>
        </div>
        <div className="admin-header-actions">
          <FinanceReminderBell onOpenAccounting={() => setTab("accounting")} />
          <Button variant="glass" onClick={() => {
            logoutAdmin();
            navigate("/admin/login");
          }}>
            {strings.adminLogout}
          </Button>
        </div>
      </header>

      <div className="admin-dashboard__layout">
        <aside className="account-nav admin-nav" aria-label={strings.adminDashboard}>
          {tabs.map(([key, label]) => (
            <button key={key} type="button" className={tab === key ? "is-active" : ""} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </aside>

        <div className="account-content">
          {tab === "overview" && (
            <div className="account-stack">
              <div className="admin-kpis">
                <Glass variant="regular" className="admin-kpi" style={{ borderRadius: 20, padding: 22 }}>
                  <span>{strings.adminTotalSales}</span>
                  <Price value={totalSales} />
                </Glass>
                <Glass variant="regular" className="admin-kpi" style={{ borderRadius: 20, padding: 22 }}>
                  <span>{strings.adminRegisteredUsers}</span>
                  <b>{snapshot.users.length}</b>
                </Glass>
                <Glass variant="regular" className="admin-kpi" style={{ borderRadius: 20, padding: 22 }}>
                  <span>{strings.adminPendingOrders}</span>
                  <b>{pendingOrders}</b>
                </Glass>
              </div>
              <Glass variant="regular" className="account-panel" style={{ borderRadius: 22, padding: 24 }}>
                <div className="account-section-head">
                  <div>
                    <p className="eyebrow">{strings.adminRecentOrders}</p>
                    <h2>{strings.adminOrders}</h2>
                  </div>
                  <Button variant="glass" onClick={() => setTab("orders")}>{strings.adminOrders}</Button>
                </div>
                {snapshot.purchases.length === 0 ? <p>{strings.adminNoData}</p> : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>{strings.trackingCode}</th><th>{strings.customerName}</th><th>{strings.orderTotal}</th><th>{strings.orderStatus}</th></tr></thead>
                      <tbody>
                        {snapshot.purchases.slice(-5).reverse().map((purchase) => {
                          const user = snapshot.users.find((candidate) => candidate.id === purchase.user_id);
                          return (
                            <tr key={purchase.id}>
                              <td>{purchase.tracking_code}</td>
                              <td>{user?.full_name ?? strings.account}</td>
                              <td><Price value={purchase.total_toman} /></td>
                              <td>{statusLabel(purchase.status)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Glass>
            </div>
          )}

          {tab === "accounting" && <AdminAccountingRoute embedded />}

          {tab === "campaigns" && <AdminCampaignRoute embedded />}

          {tab === "orders" && (
            <Glass variant="regular" className="account-panel" style={{ borderRadius: 22, padding: 24 }}>
              <p className="eyebrow">{strings.adminOrders}</p>
              {snapshot.purchases.length === 0 ? <p>{strings.adminNoData}</p> : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>{strings.trackingCode}</th><th>{strings.orderDate}</th><th>{strings.shippingMethod}</th><th>{strings.orderTotal}</th><th>{strings.orderStatus}</th></tr></thead>
                    <tbody>
                      {snapshot.purchases.slice().reverse().map((purchase) => (
                        <tr key={purchase.id}>
                          <td>{purchase.tracking_code}</td>
                          <td>{formatPersianDate(purchase.created_at)}</td>
                          <td>{shippingMethodLabel(purchase.shipping_method)}</td>
                          <td><Price value={purchase.total_toman} /></td>
                          <td>
                            <select
                              aria-label={`${strings.orderStatus}: ${purchase.tracking_code}`}
                              value={purchase.status}
                              onChange={(event) => handleStatusChange(purchase.order_id, event.target.value as PurchaseStatus)}
                            >
                              <option value="pending_payment">{strings.orderStatusPending}</option>
                              <option value="paid">{strings.orderStatusPaid}</option>
                              <option value="failed">{strings.orderStatusFailed}</option>
                              <option value="processing">{strings.orderStatusProcessing}</option>
                              <option value="shipped">{strings.orderStatusShipped}</option>
                              <option value="delivered">{strings.orderStatusDelivered}</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Glass>
          )}

          {tab === "users" && (
            <Glass variant="regular" className="account-panel" style={{ borderRadius: 22, padding: 24 }}>
              <p className="eyebrow">{strings.adminUsers}</p>
              {snapshot.users.length === 0 ? <p>{strings.adminNoData}</p> : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>{strings.fullName}</th><th>{strings.customerPhone}</th><th>{strings.email}</th><th>{strings.orderDate}</th></tr></thead>
                    <tbody>
                      {snapshot.users.map((user) => (
                        <tr key={user.id}>
                          <td>{user.full_name}</td>
                          <td>{user.phone}</td>
                          <td>{user.email || "—"}</td>
                          <td>{formatPersianDate(user.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Glass>
          )}

          {tab === "products" && (
            <Glass variant="regular" className="account-panel" style={{ borderRadius: 22, padding: 24 }}>
              <p className="eyebrow">{strings.adminProducts}</p>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>{strings.products}</th><th>{strings.priceFrom}</th><th>{strings.productStock}</th><th>{strings.style}</th></tr></thead>
                  <tbody>
                    {demoCurtainSummaries.map((product) => (
                      <tr key={product.id}>
                        <td>{product.name_fa}</td>
                        <td><Price value={product.base_price_toman} /></td>
                        <td>{product.stock_quantity}</td>
                        <td>{curtainTypeLabel(product.type)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Glass>
          )}

          {tab === "shipping" && (
            <div className="shipping-method-grid">
              {[
                ["post", strings.shippingPost, strings.shippingPostHint],
                ["tipax", strings.shippingTipax, strings.shippingTipaxHint],
                ["courier", strings.shippingCourier, strings.shippingCourierHint],
                ["pickup", strings.shippingPickup, strings.shippingPickupHint],
              ].map(([key, label, hint]) => (
                <Glass key={key} variant="regular" className="shipping-method-card" style={{ borderRadius: 20, padding: 22 }}>
                  <strong>{label}</strong>
                  <p>{hint}</p>
                  <small>{strings.shippingCost}: {strings.shippingCostCalculated}</small>
                </Glass>
              ))}
            </div>
          )}

          {tab === "payment" && <AdminPaymentRoute embedded />}
          {tab === "sms" && <AdminSmsRoute embedded />}
          {tab === "trust" && <AdminTrustRoute embedded />}
        </div>
      </div>
    </div>
  );
}
