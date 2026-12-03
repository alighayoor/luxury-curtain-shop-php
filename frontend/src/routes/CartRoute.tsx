import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Glass } from "glisse";
import { getCatalogOptions, listCurtains, validateCart } from "../lib/api";
import { CartLineItem } from "../components/commerce/CartLineItem";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingFallback } from "../components/common/LoadingFallback";
import { Price } from "../components/common/Price";
import { useCartStore } from "../stores/cart-store";
import { strings } from "../strings";
import type {
  CartValidation,
  CatalogOptions,
  CurtainSummary,
} from "../types/product";

export default function CartRoute() {
  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const [options, setOptions] = useState<CatalogOptions | null>(null);
  const [products, setProducts] = useState<CurtainSummary[]>([]);
  const [validation, setValidation] = useState<CartValidation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    void Promise.all([
      getCatalogOptions(controller.signal),
      listCurtains(controller.signal),
      items.length > 0 ? validateCart(items, controller.signal) : Promise.resolve(null),
    ])
      .then(([nextOptions, nextProducts, nextValidation]) => {
        if (controller.signal.aborted) return;
        setOptions(nextOptions);
        setProducts(nextProducts);
        setValidation(nextValidation);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : strings.cartError);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [items, reloadKey]);

  const productMap = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  if (loading && !options) return <LoadingFallback />;
  if (error && !options) {
    return (
      <div className="route-state">
        <ErrorState message={error} onRetry={() => setReloadKey((current) => current + 1)} />
      </div>
    );
  }

  return (
    <div className="commerce-page">
      <header className="page-heading">
        <p className="eyebrow">{strings.brand}</p>
        <h1>{strings.cartTitle}</h1>
        <p>{items.length > 0 ? strings.cartSummary : strings.cartEmpty}</p>
      </header>

      {items.length === 0 ? (
        <Glass variant="regular" className="empty-state" style={{ borderRadius: 24, padding: 32 }}>
          <div className="empty-state__icon" aria-hidden="true">◇</div>
          <h2>{strings.emptyCartLabel}</h2>
          <p>{strings.cartEmpty}</p>
          <Button variant="filled" onClick={() => navigate("/store")}>
            {strings.cartEmptyAction}
          </Button>
        </Glass>
      ) : (
        <div className="cart-layout">
          <div className="cart-lines">
            {items.map((item) => {
              const key = `${item.curtain_id}:${item.color_id}:${item.pattern_id}:${item.fabric_id}`;
              return (
                <CartLineItem
                  key={key}
                  item={item}
                  product={productMap.get(item.curtain_id) ?? null}
                  options={options ?? { colors: [], patterns: [], fabrics: [] }}
                  validated={validation?.items.find(
                    (line) =>
                      line.curtain_id === item.curtain_id &&
                      line.color_id === item.color_id &&
                      line.pattern_id === item.pattern_id &&
                      line.fabric_id === item.fabric_id,
                  ) ?? null}
                  onQuantityChange={(quantity) => updateQuantity(item, quantity)}
                  onRemove={() => removeItem(item)}
                />
              );
            })}
            {error && (
              <div className="notice notice--error" role="alert">
                {error}
                <Button size="sm" onClick={() => setReloadKey((current) => current + 1)}>
                  {strings.retry}
                </Button>
              </div>
            )}
          </div>

          <Glass variant="regular" className="order-summary" style={{ borderRadius: 22, padding: 22 }}>
            <h2>{strings.cartSummary}</h2>
            <dl>
              <div>
                <dt>{strings.subtotal}</dt>
                <dd>{validation ? <Price value={validation.subtotal_toman} /> : strings.loading}</dd>
              </div>
              {validation && validation.discount_toman > 0 && (
                <div className="order-summary__discount">
                  <dt>تخفیف جشنواره</dt>
                  <dd><Price value={validation.discount_toman} /></dd>
                </div>
              )}
              <div>
                <dt>{strings.tax}</dt>
                <dd>{validation ? <Price value={validation.tax_toman} /> : strings.loading}</dd>
              </div>
              <div className="order-summary__total">
                <dt>{strings.total}</dt>
                <dd>{validation ? <Price value={validation.total_toman} /> : strings.loading}</dd>
              </div>
            </dl>
            <Button
              variant="filled"
              size="lg"
              onClick={() => navigate("/checkout")}
              disabled={!validation || validation.items.some((line) => !line.available)}
            >
              {strings.continueToCheckout}
            </Button>
          </Glass>
        </div>
      )}
    </div>
  );
}
