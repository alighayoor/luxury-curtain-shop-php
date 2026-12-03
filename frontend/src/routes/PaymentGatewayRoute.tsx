import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, Glass } from "glisse";
import { formatToman, toPersianDigits } from "../lib/currency";
import { strings } from "../strings";

export default function PaymentGatewayRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const transactionId = searchParams.get("transid") ?? "";
  const invoiceId = searchParams.get("invoice_id") ?? searchParams.get("invoiceId") ?? searchParams.get("order_id") ?? "";
  const amountToman = Number(searchParams.get("amount") ?? "0");

  if (!transactionId || !invoiceId) {
    return (
      <div className="route-state">
        <Glass variant="regular" style={{ borderRadius: 24, padding: 30 }}>
          <h1>{strings.paymentError}</h1>
          <p>{strings.paymentVerificationError}</p>
          <Button variant="filled" onClick={() => navigate("/store")}>
            {strings.paymentReturnToStore}
          </Button>
        </Glass>
      </div>
    );
  }

  const callbackParams = new URLSearchParams({
    transid: transactionId,
    invoice_id: invoiceId,
  });
  if (Number.isInteger(amountToman) && amountToman > 0) callbackParams.set("amount", String(amountToman));

  return (
    <div className="commerce-page payment-page">
      <Glass variant="regular" className="payment-card" style={{ borderRadius: 28, padding: 32 }}>
        <div className="payment-provider-mark" aria-hidden="true">✦</div>
        <p className="eyebrow">{strings.paymentProvider}</p>
        <h1>{strings.paymentTitle}</h1>
        <p>{strings.paymentIntro}</p>
        <dl className="payment-details">
          <div>
            <dt>{strings.paymentInvoice}</dt>
            <dd>{toPersianDigits(invoiceId)}</dd>
          </div>
          <div>
            <dt>{strings.paymentAmount}</dt>
            <dd>{amountToman > 0 ? formatToman(amountToman) : "مطابق مبلغ سفارش"}</dd>
          </div>
          <div>
            <dt>{strings.paymentTransaction}</dt>
            <dd>{toPersianDigits(transactionId)}</dd>
          </div>
        </dl>
        <div className="payment-actions">
          <Button
            variant="filled"
            size="lg"
            onClick={() => navigate(`/payment/callback?${callbackParams.toString()}&status=1`)}
          >
            {strings.paymentContinue}
          </Button>
          <Button
            variant="glass"
            size="lg"
            onClick={() => navigate(`/payment/callback?${callbackParams.toString()}&status=0`)}
          >
            {strings.paymentCancel}
          </Button>
        </div>
        <small className="payment-note">{strings.paymentRedirectHint}</small>
      </Glass>
    </div>
  );
}
