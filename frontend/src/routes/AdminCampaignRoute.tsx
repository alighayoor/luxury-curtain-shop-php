import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { Button, Glass } from "glisse";
import { SaleCampaignPanel } from "../components/product/SaleCampaignPanel";
import {
  loadSaleCampaigns,
  removeSaleCampaignRemote,
  saveSaleCampaignRemote,
} from "../lib/campaign-api";
import {
  calculateSalePrice,
  defaultSaleCampaignInput,
  getSaleCampaignStatus,
  validateSaleCampaignInput,
} from "../lib/campaign-storage";
import { demoCurtainSummaries } from "../data/demo-catalog";
import { formatPersianDateShort } from "../lib/persian-date";
import { Price } from "../components/common/Price";
import { isAdminAuthenticated } from "../lib/admin-auth";
import type {
  SaleCampaign,
  SaleCampaignInput,
  SaleCampaignStatus,
} from "../types/campaign";

interface AdminCampaignRouteProps {
  embedded?: boolean;
}

const statusLabels: Record<SaleCampaignStatus, string> = {
  active: "فعال",
  upcoming: "در آستانه آغاز",
  expired: "منقضی‌شده",
  disabled: "غیرفعال",
};

function toDateTimeLocal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (number: number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIso(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function createEmptyForm(): SaleCampaignInput {
  const input = defaultSaleCampaignInput();
  return {
    ...input,
    starts_at: toDateTimeLocal(input.starts_at),
    ends_at: toDateTimeLocal(input.ends_at),
  };
}

function toFormInput(campaign: SaleCampaign): SaleCampaignInput {
  return {
    title: campaign.title,
    description: campaign.description,
    badge_text: campaign.badge_text,
    discount_type: campaign.discount_type,
    discount_value: campaign.discount_value,
    applies_to: campaign.applies_to,
    product_ids: [...campaign.product_ids],
    starts_at: toDateTimeLocal(campaign.starts_at),
    ends_at: toDateTimeLocal(campaign.ends_at),
    enabled: campaign.enabled,
  };
}

export default function AdminCampaignRoute({ embedded = false }: AdminCampaignRouteProps) {
  const [campaigns, setCampaigns] = useState<SaleCampaign[]>([]);
  const [form, setForm] = useState<SaleCampaignInput>(() => createEmptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!embedded && !isAdminAuthenticated()) {
    return <Navigate to="/admin/login?next=/admin/campaigns" replace />;
  }

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      setCampaigns(await loadSaleCampaigns());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "بارگذاری جشنواره‌ها ممکن نشد.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const preview = useMemo<SaleCampaign>(() => {
    const now = new Date().toISOString();
    return {
      id: "campaign_preview",
      ...form,
      starts_at: toIso(form.starts_at),
      ends_at: toIso(form.ends_at),
      created_at: now,
      updated_at: now,
    };
  }, [form]);

  const previewPrices = calculateSalePrice(12_000_000, preview);

  const updateForm = <K extends keyof SaleCampaignInput>(
    key: K,
    value: SaleCampaignInput[K],
  ) => {
    setMessage(null);
    setError(null);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setError(null);
    const payload: SaleCampaignInput = {
      ...form,
      starts_at: toIso(form.starts_at),
      ends_at: toIso(form.ends_at),
    };
    const errors = validateSaleCampaignInput(payload);
    if (errors.length > 0) {
      setError("مقادیر جشنواره را بررسی کنید.");
      return;
    }
    try {
      await saveSaleCampaignRemote(payload, editingId ?? undefined);
      setForm(createEmptyForm());
      setEditingId(null);
      setMessage(editingId ? "جشنواره تخفیف به‌روزرسانی شد." : "جشنواره تخفیف ایجاد شد.");
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "ذخیره جشنواره ممکن نشد.");
    }
  };

  const handleEdit = (campaign: SaleCampaign) => {
    setEditingId(campaign.id);
    setForm(toFormInput(campaign));
    setMessage(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggle = async (campaign: SaleCampaign) => {
    try {
      await saveSaleCampaignRemote(
        { ...toFormInput(campaign), enabled: !campaign.enabled },
        campaign.id,
      );
      setMessage(campaign.enabled ? "جشنواره غیرفعال شد." : "جشنواره فعال شد.");
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "تغییر وضعیت ممکن نشد.");
    }
  };

  const handleRemove = async (campaign: SaleCampaign) => {
    try {
      await removeSaleCampaignRemote(campaign.id);
      if (editingId === campaign.id) {
        setEditingId(null);
        setForm(createEmptyForm());
      }
      setMessage("جشنواره تخفیف حذف شد.");
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "حذف جشنواره ممکن نشد.");
    }
  };

  return (
    <div className={embedded ? "admin-campaign-embed" : "commerce-page admin-page"}>
      {!embedded && (
        <header className="page-heading">
          <p className="eyebrow">فروش ویژه</p>
          <h1>جشنواره‌های تخفیف</h1>
          <p>کمپین‌های زمان‌دار تخفیف را برای محصولات منتخب بسازید و مدیریت کنید.</p>
        </header>
      )}

      {message && <div className="notice notice--success" role="status">{message}</div>}
      {error && <div className="notice notice--error" role="alert">{error}</div>}

      <div className="campaign-admin-layout">
        <Glass variant="regular" className="campaign-form-panel" style={{ borderRadius: 24, padding: 24 }}>
          <div className="account-section-head">
            <div>
              <p className="eyebrow">{editingId ? "ویرایش کمپین" : "کمپین جدید"}</p>
              <h2>{editingId ? "ویرایش جشنواره تخفیف" : "ساخت جشنواره تخفیف"}</h2>
            </div>
            {editingId && (
              <Button variant="glass" size="sm" onClick={() => { setEditingId(null); setForm(createEmptyForm()); }}>
                لغو ویرایش
              </Button>
            )}
          </div>
          <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="campaign-title">عنوان جشنواره</label>
                <input id="campaign-title" value={form.title} onChange={(event) => updateForm("title", event.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="campaign-badge">متن نشان تخفیف</label>
                <input id="campaign-badge" value={form.badge_text} onChange={(event) => updateForm("badge_text", event.target.value)} required />
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="campaign-description">توضیحات نمایشی</label>
              <textarea id="campaign-description" rows={3} value={form.description} onChange={(event) => updateForm("description", event.target.value)} />
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="campaign-discount-type">نوع تخفیف</label>
                <select id="campaign-discount-type" value={form.discount_type} onChange={(event) => updateForm("discount_type", event.target.value as SaleCampaignInput["discount_type"])}>
                  <option value="percentage">درصدی</option>
                  <option value="fixed">مبلغ ثابت تومان</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="campaign-discount-value">{form.discount_type === "percentage" ? "درصد تخفیف" : "مبلغ تخفیف (تومان)"}</label>
                <input id="campaign-discount-value" type="number" min="1" max={form.discount_type === "percentage" ? 90 : 400000000} value={form.discount_value || ""} onChange={(event) => updateForm("discount_value", Number(event.target.value))} required />
              </div>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="campaign-start">زمان شروع</label>
                <input id="campaign-start" type="datetime-local" value={form.starts_at} onChange={(event) => updateForm("starts_at", event.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="campaign-end">زمان پایان</label>
                <input id="campaign-end" type="datetime-local" value={form.ends_at} onChange={(event) => updateForm("ends_at", event.target.value)} required />
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="campaign-scope">دامنه اعمال تخفیف</label>
              <select id="campaign-scope" value={form.applies_to} onChange={(event) => updateForm("applies_to", event.target.value as SaleCampaignInput["applies_to"])}>
                <option value="all">همه محصولات</option>
                <option value="products">فقط محصولات انتخاب‌شده</option>
              </select>
            </div>
            {form.applies_to === "products" && (
              <fieldset className="campaign-product-field">
                <legend>محصولات مشمول تخفیف</legend>
                <div className="campaign-product-grid">
                  {demoCurtainSummaries.map((product) => (
                    <label key={product.id}>
                      <input
                        type="checkbox"
                        checked={form.product_ids.includes(product.id)}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...form.product_ids, product.id]
                            : form.product_ids.filter((id) => id !== product.id);
                          updateForm("product_ids", next);
                        }}
                      />
                      <span>{product.name_fa}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <label className="admin-toggle">
              <input type="checkbox" checked={form.enabled} onChange={(event) => updateForm("enabled", event.target.checked)} />
              <span>فعال‌سازی نمایش خودکار جشنواره</span>
            </label>
            <div className="admin-actions">
              <Button variant="filled" type="submit">{editingId ? "ذخیره تغییرات" : "ایجاد جشنواره"}</Button>
            </div>
          </form>
        </Glass>

        <Glass variant="regular" className="campaign-preview-panel" style={{ borderRadius: 24, padding: 24 }}>
          <div className="account-section-head">
            <div>
              <p className="eyebrow">پیش‌نمایش زنده</p>
              <h2>نمای صفحه محصول</h2>
            </div>
            <span className={`campaign-status campaign-status--${getSaleCampaignStatus(preview)}`}>
              {statusLabels[getSaleCampaignStatus(preview)]}
            </span>
          </div>
          <SaleCampaignPanel
            campaign={preview}
            productName="پرده انتخابی"
            originalUnitPriceToman={12_000_000}
            discountedUnitPriceToman={previewPrices.discountedPriceToman}
            originalTotalPriceToman={12_000_000}
            discountedTotalPriceToman={previewPrices.discountedPriceToman}
            onAction={() => undefined}
          />
        </Glass>
      </div>

      <Glass variant="regular" className="campaign-list-panel" style={{ borderRadius: 24, padding: 24 }}>
        <div className="account-section-head">
          <div>
            <p className="eyebrow">کمپین‌های ثبت‌شده</p>
            <h2>جشنواره‌های تخفیف و فروش ویژه</h2>
          </div>
          <Button variant="glass" size="sm" onClick={() => void refresh()}>به‌روزرسانی</Button>
        </div>
        {loading ? (
          <p>در حال بارگذاری...</p>
        ) : campaigns.length === 0 ? (
          <p className="accounting-empty">هنوز جشنواره‌ای ثبت نشده است.</p>
        ) : (
          <div className="campaign-list">
            {campaigns.map((campaign) => {
              const status = getSaleCampaignStatus(campaign);
              return (
                <article key={campaign.id} className="campaign-card">
                  <div className="campaign-card__head">
                    <div>
                      <strong>{campaign.title}</strong>
                      <small>{campaign.applies_to === "all" ? "همه محصولات" : `${campaign.product_ids.length.toLocaleString("fa-IR")} محصول منتخب`}</small>
                    </div>
                    <span className={`campaign-status campaign-status--${status}`}>{statusLabels[status]}</span>
                  </div>
                  <p>{campaign.description}</p>
                  <div className="campaign-card__meta">
                    <span><Price value={campaign.discount_value} includeSuffix={campaign.discount_type === "fixed"} /> {campaign.discount_type === "percentage" ? "درصد تخفیف" : "تخفیف ثابت"}</span>
                    <span>{formatPersianDateShort(campaign.starts_at)} تا {formatPersianDateShort(campaign.ends_at)}</span>
                  </div>
                  <div className="campaign-card__actions">
                    <Button size="sm" variant="glass" onClick={() => handleEdit(campaign)}>ویرایش</Button>
                    <Button size="sm" variant="glass" onClick={() => void handleToggle(campaign)}>{campaign.enabled ? "غیرفعال‌سازی" : "فعال‌سازی"}</Button>
                    <Button size="sm" destructive onClick={() => void handleRemove(campaign)}>حذف</Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Glass>
    </div>
  );
}
