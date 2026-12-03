import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, Glass } from "glisse";
import { Price } from "../components/common/Price";
import { verifyPayment } from "../lib/payment-api";
import { recordPurchasePayment } from "../lib/account-storage";
import { useCartStore } from "../stores/cart-store";
import { strings } from "../strings";
import type { PaymentVerification } from "../types/payment";

export default function PaymentCallbackRoute() {
  const navigate = useNavigate();
  const clearCart = useCartStore((state) => state.clear);
  const [searchParams] = useSearchParams();
  const [result, setResult] = useState<PaymentVerification | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const transactionId = searchParams.get("transid") ?? "";
  const invoiceId = searchParams.get("invoice_id") ?? searchParams.get("invoiceId") ?? searchParams.get("order_id") ?? "";
  const amountToman = Number(searchParams.get("amount") ?? "0");
  const gatewayStatus = searchParams.get("status") ?? "0";

  useEffect(() => {
    if (!transactionId || !invoiceId || !Number.isInteger(amountToman) || amountToman <= 0) {
      setError(strings.paymentVerificationError);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    verifyPayment(
      {
        transaction_id: transactionId,
        invoice_id: invoiceId,
        ...(amountToman > 0 ? { amount_toman: amountToman } : {}),
        status: gatewayStatus,
        ...(searchParams.get("tracking_number") === null
          ? {}
          : { tracking_number: searchParams.get("tracking_number") ?? "" }),
        ...(searchParams.get("bank") === null ? {} : { bank: searchParams.get("bank") ?? "" }),
        ...(searchParams.get("cardnumber") === null
          ? {}
          : { cardnumber: searchParams.get("cardnumber") ?? "" }),
      },
      controller.signal,
    )
      .then((verification) => {
        if (controller.signal.aborted) return;
        setResult(verification);
        recordPurchasePayment(
          invoiceId,
          {
            transaction_id: verification.transaction_id,
            amount_toman: verification.amount_toman,
            status: verification.status,
            ...(verification.tracking_number === undefined
              ? {}
              : { tracking_number: verification.tracking_number }),
            ...(verification.bank === undefined ? {} : { bank: verification.bank }),
            ...(verification.cardnumber === undefined
              ? {}
              : { cardnumber: verification.cardnumber }),
          },
        );
        if (verification.status === "paid" || verification.status === "already_paid") {
          clearCart();
          navigate("/order/confirmed", { replace: true });
        }
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          recordPurchasePayment(invoiceId, {
            transaction_id: transactionId,
            amount_toman: amountToman,
            status: "failed",
          });
          setError(requestError instanceof Error ? requestError.message : strings.paymentError);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [amountToman, clearCart, gatewayStatus, invoiceId, navigate, reloadKey, searchParams, transactionId]);

  if (loading) {
    return (
      <div className="route-state">
        <Glass variant="regular" style={{ borderRadius: 24, padding: 30 }}>
          <h1>{strings.paymentRedirecting}</h1>
          <p>{strings.paymentRedirectHint}</p>
        </Glass>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="route-state">
        <Glass variant="regular" style={{ borderRadius: 24, padding: 30 }}>
          <div className="payment-status-icon payment-status-icon--error" aria-hidden="true">!</div>
          <h1>{strings.paymentFailed}</h1>
          <p>{error ?? strings.paymentVerificationError}</p>
          <div className="payment-actions">
            <Button variant="filled" onClick={() => setReloadKey((current) => current + 1)}>
              {strings.paymentRetry}
            </Button>
            <Button variant="glass" onClick={() => navigate("/store")}>
              {strings.paymentReturnToStore}
            </Button>
          </div>
        </Glass>
      </div>
    );
  }

  return (
    <div className="commerce-page payment-page">
      <Glass variant="regular" className="payment-card" style={{ borderRadius: 28, padding: 32 }}>
        <div className="payment-status-icon" aria-hidden="true">✓</div>
        <p className="eyebrow">{strings.success}</p>
        <h1>{result.status === "already_paid" ? strings.paymentAlreadyVerified : strings.paymentSuccess}</h1>
        <p>{strings.orderConfirmedHint}</p>
        <dl className="payment-details">
          <div>
            <dt>{strings.paymentInvoice}</dt>
            <dd>{result.invoice_id}</dd>
          </div>
          <div>
            <dt>{strings.paymentAmount}</dt>
            <dd><Price value={result.amount_toman} /></dd>
          </div>
          <div>
            <dt>{strings.paymentTransaction}</dt>
            <dd>{result.transaction_id}</dd>
          </div>
        </dl>
      </Glass>
    </div>
  );
}
