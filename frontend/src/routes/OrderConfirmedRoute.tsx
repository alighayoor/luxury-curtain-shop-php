import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Glass } from "glisse";
import { loadLastOrder } from "../lib/order-storage";
import { formatPersianDate } from "../lib/persian-date";
import { Price } from "../components/common/Price";
import { strings } from "../strings";
import type { OrderConfirmation } from "../types/product";

export default function OrderConfirmedRoute() {
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderConfirmation | null>(null);

  useEffect(() => {
    setOrder(loadLastOrder());
  }, []);

  if (!order) {
    return (
      <div className="route-state">
        <Glass variant="regular" style={{ borderRadius: 22, padding: 28 }}>
          <h1>{strings.orderNotFound}</h1>
          <p>{strings.orderNotFoundHint}</p>
          <Button variant="filled" onClick={() => navigate("/store")}>
            {strings.continueShopping}
          </Button>
        </Glass>
      </div>
    );
  }

  return (
    <div className="commerce-page confirmation-page">
      <Glass variant="regular" className="confirmation-card" style={{ borderRadius: 28, padding: 32 }}>
        <div className="confirmation-mark" aria-hidden="true">✓</div>
        <p className="eyebrow">{strings.success}</p>
        <h1>{strings.orderConfirmed}</h1>
        <p>{strings.orderConfirmedHint}</p>
        <dl>
          <div>
            <dt>{strings.trackingCode}</dt>
            <dd className="tracking-code">{order.tracking_code_display}</dd>
          </div>
          <div>
            <dt>{strings.orderDate}</dt>
            <dd>{formatPersianDate(order.created_at)}</dd>
          </div>
          <div>
            <dt>{strings.orderTotal}</dt>
            <dd><Price value={order.total_toman} /></dd>
          </div>
        </dl>
        <Button variant="filled" onClick={() => navigate("/store")}>
          {strings.continueShopping}
        </Button>
      </Glass>
    </div>
  );
}
