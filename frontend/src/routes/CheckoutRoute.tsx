import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Glass, Input } from "glisse";
import { createOrder, validateCart } from "../lib/api";
import { initiatePayment } from "../lib/payment-api";
import { saveLastOrder } from "../lib/order-storage";
import { listAddresses, saveAddress, savePurchase } from "../lib/account-storage";
import { validateCheckout } from "../lib/validation";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingFallback } from "../components/common/LoadingFallback";
import { Price } from "../components/common/Price";
import { useAccountStore } from "../stores/account-store";
import { useCartStore } from "../stores/cart-store";
import { useUiStore } from "../stores/ui-store";
import { strings } from "../strings";
import type { ShippingMethod } from "../types/account";
import type { CartValidation, CustomerInput } from "../types/product";
import type { CheckoutValidationErrors } from "../lib/validation";

const shippingOptions: Array<{ id: ShippingMethod; label: string; hint: string }> = [
  { id: "post", label: strings.shippingPost, hint: strings.shippingPostHint },
  { id: "tipax", label: strings.shippingTipax, hint: strings.shippingTipaxHint },
  { id: "courier", label: strings.shippingCourier, hint: strings.shippingCourierHint },
  { id: "pickup", label: strings.shippingPickup, hint: strings.shippingPickupHint },
];

export default function CheckoutRoute() {
  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const currentUser = useAccountStore((state) => state.currentUser);
  const showToast = useUiStore((state) => state.showToast);
  const [validation, setValidation] = useState<CartValidation | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});
  const [saveAddressForLater, setSaveAddressForLater] = useState(true);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("post");
  const [customer, setCustomer] = useState<CustomerInput>({
    name: "",
    phone: "",
    address: "",
    note: "",
    province: "",
    city: "",
    postal_code: "",
    building_number: "",
    unit: "",
    shipping_method: "post",
  });
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    const addresses = listAddresses(currentUser.id);
    const address = addresses.find((candidate) => candidate.is_default) ?? addresses[0];
    setCustomer((current) => ({
      ...current,
      name: current.name || currentUser.full_name,
      phone: current.phone || currentUser.phone,
      province: current.province || address?.province || "",
      city: current.city || address?.city || "",
      address: current.address || address?.address_line || "",
      postal_code: current.postal_code || address?.postal_code || "",
      building_number: current.building_number || address?.building_number || "",
      unit: current.unit || address?.unit || "",
      shipping_method: current.shipping_method || address?.shipping_method || "post",
    }));
    if (address?.shipping_method) setShippingMethod(address.shipping_method);
  }, [currentUser]);

  useEffect(() => {
    if (items.length === 0) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    validateCart(items, controller.signal)
      .then((nextValidation) => {
        if (!controller.signal.aborted) setValidation(nextValidation);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setRequestError(error instanceof Error ? error.message : strings.cartError);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [items]);

  const handleSubmit = async () => {
    const nextErrors = validateCheckout({ ...customer, shipping_method: shippingMethod }, items);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || items.length === 0) return;
    setSubmitting(true);
    setRequestError(null);
    if (!idempotencyKeyRef.current) {
      const idempotencyKey =
        window.localStorage.getItem("checkout-idempotency-key") ??
        (window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
      idempotencyKeyRef.current = idempotencyKey;
      window.localStorage.setItem("checkout-idempotency-key", idempotencyKey);
    }
    try {
      const orderInput = {
        items,
        customer: { ...customer, shipping_method: shippingMethod },
      };
      const order = await createOrder(orderInput, idempotencyKeyRef.current);
      saveLastOrder(order);
      let savedAddress = null;
      if (currentUser && saveAddressForLater) {
        savedAddress = saveAddress(currentUser.id, {
          label: "نشانی خرید",
          recipient_name: customer.name,
          phone: customer.phone,
          province: customer.province ?? "",
          city: customer.city ?? "",
          address_line: customer.address,
          postal_code: customer.postal_code ?? "",
          building_number: customer.building_number ?? "",
          unit: customer.unit ?? "",
          shipping_method: shippingMethod,
          is_default: true,
        });
      }
      if (currentUser) {
        savePurchase(currentUser.id, {
          order_id: order.order_id,
          tracking_code: order.tracking_code_display,
          status: "pending_payment",
          items,
          subtotal_toman: order.subtotal_toman,
          tax_toman: order.tax_toman,
          total_toman: order.total_toman,
          shipping_method: shippingMethod,
          address: savedAddress,
        });
      }
      const payment = await initiatePayment({
        order_id: order.order_id,
        invoice_id: order.tracking_code_display,
        amount_toman: order.total_toman,
        customer: { ...customer, shipping_method: shippingMethod },
      });
      window.localStorage.removeItem("checkout-idempotency-key");
      window.location.assign(payment.redirect_url);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : strings.orderError);
      showToast(strings.orderError, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingFallback />;

  if (items.length === 0) {
    return (
      <div className="route-state">
        <ErrorState
          message={strings.validationItems}
          actionLabel={strings.cartEmptyAction}
          onAction={() => navigate("/store")}
        />
      </div>
    );
  }

  return (
    <div className="commerce-page checkout-page">
      <header className="page-heading">
        <p className="eyebrow">{strings.brand}</p>
        <h1>{strings.checkoutTitle}</h1>
        <p>{strings.checkoutIntro}</p>
        {!currentUser && <p className="checkout-login-hint">{strings.loginRequired} <Link to={`/login?next=${encodeURIComponent("/checkout")}`}>{strings.login}</Link></p>}
      </header>

      <div className="checkout-layout">
        <Glass variant="regular" className="checkout-form" style={{ borderRadius: 22, padding: 24 }}>
          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="customer-name">{strings.customerName}</label>
              <Input id="customer-name" size="lg" value={customer.name} placeholder={strings.customerNamePlaceholder} onValueChange={(name) => setCustomer((current) => ({ ...current, name }))} aria-invalid={Boolean(errors.name)} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="customer-phone">{strings.customerPhone}</label>
              <Input id="customer-phone" size="lg" inputMode="tel" value={customer.phone} placeholder={strings.customerPhonePlaceholder} onValueChange={(phone) => setCustomer((current) => ({ ...current, phone }))} aria-invalid={Boolean(errors.phone)} />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
            </div>
          </div>

          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="customer-province">{strings.province}</label>
              <Input id="customer-province" value={customer.province ?? ""} onValueChange={(province) => setCustomer((current) => ({ ...current, province }))} aria-invalid={Boolean(errors.province)} />
              {errors.province && <span className="field-error">{errors.province}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="customer-city">{strings.city}</label>
              <Input id="customer-city" value={customer.city ?? ""} onValueChange={(city) => setCustomer((current) => ({ ...current, city }))} aria-invalid={Boolean(errors.city)} />
              {errors.city && <span className="field-error">{errors.city}</span>}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="customer-address">{strings.addressLine}</label>
            <textarea id="customer-address" rows={4} value={customer.address} placeholder={strings.customerAddressPlaceholder} onChange={(event) => setCustomer((current) => ({ ...current, address: event.target.value }))} aria-invalid={Boolean(errors.address)} />
            {errors.address && <span className="field-error">{errors.address}</span>}
          </div>

          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="customer-postal">{strings.postalCode}</label>
              <Input id="customer-postal" inputMode="numeric" value={customer.postal_code ?? ""} onValueChange={(postal_code) => setCustomer((current) => ({ ...current, postal_code }))} aria-invalid={Boolean(errors.postal_code)} />
              {errors.postal_code && <span className="field-error">{errors.postal_code}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="customer-building">{strings.buildingNumber}</label>
              <Input id="customer-building" value={customer.building_number ?? ""} onValueChange={(building_number) => setCustomer((current) => ({ ...current, building_number }))} />
            </div>
            <div className="form-field">
              <label htmlFor="customer-unit">{strings.unit}</label>
              <Input id="customer-unit" value={customer.unit ?? ""} onValueChange={(unit) => setCustomer((current) => ({ ...current, unit }))} />
            </div>
          </div>

          <fieldset className="shipping-field">
            <legend>{strings.shippingMethod}</legend>
            <div className="shipping-choice-grid">
              {shippingOptions.map((option) => (
                <label key={option.id} className={`shipping-choice ${shippingMethod === option.id ? "is-selected" : ""}`}>
                  <input type="radio" name="shipping-method" value={option.id} checked={shippingMethod === option.id} onChange={() => {
                    setShippingMethod(option.id);
                    setCustomer((current) => ({ ...current, shipping_method: option.id }));
                  }} />
                  <strong>{option.label}</strong>
                  <small>{option.hint}</small>
                </label>
              ))}
            </div>
            {errors.shipping_method && <span className="field-error">{errors.shipping_method}</span>}
          </fieldset>

          <div className="form-field">
            <label htmlFor="customer-note">{strings.customerNote}</label>
            <textarea id="customer-note" rows={3} value={customer.note} placeholder={strings.customerNotePlaceholder} onChange={(event) => setCustomer((current) => ({ ...current, note: event.target.value }))} />
          </div>

          {currentUser && (
            <label className="admin-toggle">
              <input type="checkbox" checked={saveAddressForLater} onChange={(event) => setSaveAddressForLater(event.target.checked)} />
              <span>{strings.saveAddress}</span>
            </label>
          )}

          <Button variant="filled" size="lg" onClick={() => void handleSubmit()} loading={submitting} disabled={submitting}>
            {submitting ? strings.submittingOrder : strings.submitOrder}
          </Button>
          {requestError && <div className="notice notice--error" role="alert">{requestError}</div>}
        </Glass>

        <Glass variant="regular" className="order-summary" style={{ borderRadius: 22, padding: 22 }}>
          <h2>{strings.cartSummary}</h2>
          <div className="checkout-items">
            {validation?.items.map((line) => (
              <div key={line.variant_id}>
                <span>{line.quantity} ×</span>
                <Price value={line.line_total_toman} />
              </div>
            ))}
          </div>
          <dl>
            <div><dt>{strings.subtotal}</dt><dd>{validation ? <Price value={validation.subtotal_toman} /> : strings.loading}</dd></div>
            {validation && validation.discount_toman > 0 && (
              <div className="order-summary__discount">
                <dt>تخفیف جشنواره</dt>
                <dd><Price value={validation.discount_toman} /></dd>
              </div>
            )}
            <div><dt>{strings.tax}</dt><dd>{validation ? <Price value={validation.tax_toman} /> : strings.loading}</dd></div>
            <div><dt>{strings.shippingCost}</dt><dd>{strings.shippingCostCalculated}</dd></div>
            <div className="order-summary__total"><dt>{strings.total}</dt><dd>{validation ? <Price value={validation.total_toman} /> : strings.loading}</dd></div>
          </dl>
        </Glass>
      </div>
    </div>
  );
}
