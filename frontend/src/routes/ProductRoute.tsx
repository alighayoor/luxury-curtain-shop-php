import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Glass } from "glisse";
import { getCurtainProduct } from "../data/asset-manifest";
import { getCatalogOptions, getCurtain, validateCart } from "../lib/api";
import { setDocumentSeo, siteUrl } from "../lib/seo";
import { warmModelCache } from "../lib/model-preloader";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingFallback } from "../components/common/LoadingFallback";
import { CurtainCustomizer } from "../components/commerce/CurtainCustomizer";
import { ProductViewer } from "../features/product/ProductViewer";
import { saveSelection } from "../lib/account-storage";
import { getSaleCampaignPrice } from "../lib/campaign-storage";
import { loadActiveSaleCampaigns } from "../lib/campaign-api";
import { useAccountStore } from "../stores/account-store";
import { useCartStore } from "../stores/cart-store";
import { useUiStore } from "../stores/ui-store";
import { strings } from "../strings";
import type {
  CartValidation,
  CatalogOptions,
  CurtainDetail,
  CurtainSelection,
} from "../types/product";
import type { SaleCampaign } from "../types/campaign";
import type {
  ColorId,
  CurtainAdjustmentId,
  CurtainHandle,
  FabricId,
  PatternId,
} from "../types/curtain";

function getSelection(
  detail: CurtainDetail,
  params: URLSearchParams,
): Omit<CurtainSelection, "curtain_id"> {
  const colorId = detail.compatible_color_ids.find(
    (id) => id === params.get("color"),
  ) ?? detail.default_variant.color_id;
  const patternId = detail.compatible_pattern_ids.find(
    (id) => id === params.get("pattern"),
  ) ?? detail.default_variant.pattern_id;
  const fabricId = detail.compatible_fabric_ids.find(
    (id) => id === params.get("fabric"),
  ) ?? detail.default_variant.fabric_id;
  return { color_id: colorId, pattern_id: patternId, fabric_id: fabricId };
}

function getAdjustments(detail: CurtainDetail, params: URLSearchParams): Record<CurtainAdjustmentId, number> {
  return Object.fromEntries(
    detail.adjustments.map((controlId) => {
      const value = Number(params.get(`adjust-${controlId}`));
      return [
        controlId,
        Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0.5,
      ];
    }),
  ) as Record<CurtainAdjustmentId, number>;
}

export default function ProductRoute() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [detail, setDetail] = useState<CurtainDetail | null>(null);
  const [options, setOptions] = useState<CatalogOptions | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isOpen, setIsOpen] = useState(false);
  const [price, setPrice] = useState<CartValidation | null>(null);
  const [saleCampaigns, setSaleCampaigns] = useState<SaleCampaign[]>([]);
  const [priceLoading, setPriceLoading] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);
  const modelHandle = useRef<CurtainHandle | null>(null);
  const currentUser = useAccountStore((state) => state.currentUser);
  const addItem = useCartStore((state) => state.addItem);
  const showToast = useUiStore((state) => state.showToast);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError(null);
    void Promise.all([
      getCurtain(id, controller.signal),
      getCatalogOptions(controller.signal),
    ])
      .then(([nextDetail, nextOptions]) => {
        if (controller.signal.aborted) return;
        setDetail(nextDetail);
        setOptions(nextOptions);
        document.title = `${nextDetail.seo_title_fa} | ${strings.brand}`;
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(requestError instanceof Error ? requestError.message : strings.catalogError);
        }
      });
    return () => controller.abort();
  }, [id, reloadKey]);

  useEffect(() => {
    if (!detail) return;
    const line = price?.items[0];
    const priceToman = line?.unit_price_toman ?? detail.base_price_toman;
    const available = line?.available ?? detail.stock_quantity > 0;
    setDocumentSeo({
      title: detail.seo_title_fa,
      description: detail.seo_description_fa,
      path: `/store/curtain/${detail.id}`,
      image: "/video/poster_scene-01-desktop-1280.webp",
      jsonLd: [
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "خانه", item: `${siteUrl}/` },
            { "@type": "ListItem", position: 2, name: "فروشگاه", item: `${siteUrl}/store` },
            { "@type": "ListItem", position: 3, name: detail.name_fa },
          ],
        },
        {
          "@type": "Product",
          name: detail.name_fa,
          description: detail.long_description_fa,
          sku: detail.id,
          image: `${siteUrl}/video/poster_scene-01-desktop-1280.webp`,
          offers: {
            "@type": "Offer",
            url: `${siteUrl}/store/curtain/${detail.id}`,
            priceCurrency: "IRR",
            price: priceToman * 10,
            availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        },
      ],
    });
    warmModelCache(detail.model_file);
  }, [detail, price]);

  useEffect(() => {
    let active = true;
    loadActiveSaleCampaigns()
      .then((campaigns) => {
        if (active) setSaleCampaigns(campaigns);
      })
      .catch(() => {
        if (active) setSaleCampaigns([]);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const selection = useMemo(
    () => (detail ? getSelection(detail, searchParams) : null),
    [detail, searchParams],
  );
  const adjustments = useMemo(
    () => (detail ? getAdjustments(detail, searchParams) : null),
    [detail, searchParams],
  );

  const saleCampaign = useMemo(() => {
    const line = price?.items[0];
    if (!detail || !line) return null;
    const originalUnitPriceToman =
      line.original_unit_price_toman ?? line.unit_price_toman;
    return (
      saleCampaigns.find((campaign) => campaign.id === line.sale_campaign_id) ??
      getSaleCampaignPrice(
        originalUnitPriceToman,
        detail.id,
        saleCampaigns,
      ).campaign
    );
  }, [detail, price, saleCampaigns]);

  useEffect(() => {
    if (!detail || !selection) return;
    const controller = new AbortController();
    setPriceLoading(true);
    setPriceError(null);
    validateCart(
      [
        {
          curtain_id: detail.id,
          color_id: selection.color_id,
          pattern_id: selection.pattern_id,
          fabric_id: selection.fabric_id,
          quantity,
        },
      ],
      controller.signal,
    )
      .then((nextPrice) => {
        if (!controller.signal.aborted) setPrice(nextPrice);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setPrice(null);
          setPriceError(
            requestError instanceof Error ? requestError.message : strings.invalidCombination,
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setPriceLoading(false);
      });
    return () => controller.abort();
  }, [detail, quantity, selection]);

  const updateSearchParams = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(searchParams);
      next.set(key, value);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleSelectionChange = useCallback(
    (key: keyof Omit<CurtainSelection, "curtain_id">, value: string) => {
      updateSearchParams(key.replace("_id", ""), value);
    },
    [updateSearchParams],
  );

  const handleAdjustmentChange = useCallback(
    (controlId: CurtainAdjustmentId, value: number) => {
      updateSearchParams(`adjust-${controlId}`, String(value));
      modelHandle.current?.adjust(value, controlId);
    },
    [updateSearchParams],
  );

  const handleSaveSelection = () => {
    if (!detail || !selection) return;
    if (!currentUser) {
      navigate(`/login?next=${encodeURIComponent(`/store/curtain/${id}`)}`);
      showToast(strings.loginRequired, "error");
      return;
    }
    saveSelection(currentUser.id, {
      name: detail.name_fa,
      curtain_id: detail.id,
      color_id: selection.color_id,
      pattern_id: selection.pattern_id,
      fabric_id: selection.fabric_id,
      quantity,
    });
    showToast(strings.savedSelection, "success");
  };

  const handleAdd = () => {
    if (!detail || !selection || !price?.items[0]?.available) {
      showToast(priceError ?? strings.outOfStock, "error");
      return;
    }
    addItem({
      curtain_id: detail.id,
      color_id: selection.color_id,
      pattern_id: selection.pattern_id,
      fabric_id: selection.fabric_id,
      quantity,
    });
    showToast(strings.addedToCart, "success");
    navigate("/cart");
  };

  if (loadError) {
    return (
      <div className="route-state">
        <ErrorState
          message={id ? strings.productNotFound : loadError}
          onRetry={() => setReloadKey((current) => current + 1)}
          actionLabel={strings.backToStore}
          onAction={() => navigate("/store")}
        />
      </div>
    );
  }

  if (!detail || !options || !selection || !adjustments) return <LoadingFallback />;

  const validatedLine = price?.items[0];

  return (
    <div className="product-page">
      <nav className="breadcrumbs" aria-label={strings.information}>
        <Link to="/">{strings.breadcrumbHome}</Link>
        <span aria-hidden="true">/</span>
        <Link to="/store">{strings.breadcrumbStore}</Link>
        <span aria-hidden="true">/</span>
        <span>{detail.name_fa}</span>
      </nav>

      <div className="product-layout">
        <ProductViewer
          product={getCurtainProduct(detail.id)}
          variant={selection}
          adjustments={adjustments}
          isOpen={isOpen}
          handleRef={modelHandle}
          onReady={() => undefined}
          onOpen={() => setIsOpen(true)}
          onClose={() => setIsOpen(false)}
        />
        <CurtainCustomizer
          product={detail}
          options={options}
          selection={selection}
          quantity={quantity}
          unitPriceToman={validatedLine?.unit_price_toman ?? null}
          totalPriceToman={validatedLine?.line_total_toman ?? null}
          originalUnitPriceToman={
            validatedLine?.original_unit_price_toman ??
            validatedLine?.unit_price_toman ??
            null
          }
          originalTotalPriceToman={
            validatedLine?.original_line_total_toman ??
            validatedLine?.line_total_toman ??
            null
          }
          saleCampaign={saleCampaign}
          isOpen={isOpen}
          adjustments={adjustments}
          onSelectionChange={handleSelectionChange}
          onQuantityChange={setQuantity}
          onToggleOpen={() => {
            const next = !isOpen;
            setIsOpen(next);
            if (next) modelHandle.current?.open();
            else modelHandle.current?.close();
          }}
          onAdjustmentChange={handleAdjustmentChange}
          onAdd={handleAdd}
          onSaveSelection={handleSaveSelection}
          disabled={priceLoading}
        />
      </div>

      {priceError && (
        <div className="notice notice--error" role="alert">
          {priceError}
        </div>
      )}

      <section className="product-copy">
        <Glass variant="regular" style={{ borderRadius: 22, padding: 24 }}>
          <p className="eyebrow">{strings.productDetails}</p>
          <h2>{detail.name_fa}</h2>
          <p>{detail.long_description_fa}</p>
        </Glass>
        <Glass variant="regular" style={{ borderRadius: 22, padding: 24 }}>
          <p className="eyebrow">{strings.mechanism}</p>
          <p>{detail.mechanism_description_fa}</p>
          <p className="eyebrow">{strings.style}</p>
          <p>{detail.style_description_fa}</p>
        </Glass>
      </section>

      <section className="product-guide">
        <div>
          <p className="eyebrow">{strings.guideTitle}</p>
          <p>{strings.guideBody}</p>
          <small>{strings.saveSelection}</small>
        </div>
        <div>
          <p className="eyebrow">{strings.faqTitle}</p>
          <details>
            <summary>{strings.faqInstallQuestion}</summary>
            <p>{strings.faqInstallAnswer}</p>
          </details>
          <details>
            <summary>{strings.faqSampleQuestion}</summary>
            <p>{strings.faqSampleAnswer}</p>
          </details>
        </div>
      </section>
    </div>
  );
}
