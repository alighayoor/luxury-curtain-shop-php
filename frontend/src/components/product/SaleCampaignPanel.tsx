import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Price } from "../common/Price";
import { getSaleCampaignStatus } from "../../lib/campaign-storage";
import type { SaleCampaign } from "../../types/campaign";

interface SaleCampaignPanelProps {
  campaign: SaleCampaign;
  productName: string;
  originalUnitPriceToman: number;
  discountedUnitPriceToman: number;
  originalTotalPriceToman: number;
  discountedTotalPriceToman: number;
  onAction?: () => void;
}

const countdownFormatter = new Intl.NumberFormat("fa-IR", {
  minimumIntegerDigits: 2,
  useGrouping: false,
});

function getCountdown(target: string, now: number) {
  const remaining = Math.max(0, new Date(target).getTime() - now);
  return {
    days: Math.floor(remaining / 86_400_000),
    hours: Math.floor((remaining % 86_400_000) / 3_600_000),
    minutes: Math.floor((remaining % 3_600_000) / 60_000),
    seconds: Math.floor((remaining % 60_000) / 1_000),
  };
}

function Countdown({ campaign, now }: { campaign: SaleCampaign; now: number }) {
  const status = getSaleCampaignStatus(campaign, new Date(now));
  const target = status === "upcoming" ? campaign.starts_at : campaign.ends_at;
  const value = getCountdown(target, now);
  const items =
    status === "upcoming"
      ? [
          ["روز", value.days],
          ["ساعت", value.hours],
          ["دقیقه", value.minutes],
          ["ثانیه", value.seconds],
        ]
      : [
          ["روز", value.days],
          ["ساعت", value.hours],
          ["دقیقه", value.minutes],
          ["ثانیه", value.seconds],
        ];

  return (
    <div className="sale-campaign__countdown" role="timer" aria-label="کانتر معکوس جشنواره">
      <span>{status === "upcoming" ? "آغاز جشنواره تا" : "پایان این فرصت تا"}</span>
      <div>
        {items.map(([label, amount]) => (
          <b key={label}>
            <strong>{countdownFormatter.format(Number(amount))}</strong>
            <small>{label}</small>
          </b>
        ))}
      </div>
    </div>
  );
}

export function SaleCampaignPanel({
  campaign,
  productName,
  originalUnitPriceToman,
  discountedUnitPriceToman,
  originalTotalPriceToman,
  discountedTotalPriceToman,
  onAction,
}: SaleCampaignPanelProps) {
  const [now, setNow] = useState(() => Date.now());
  const panelRef = useRef<HTMLDivElement>(null);
  const status = getSaleCampaignStatus(campaign, new Date(now));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const discountLabel = useMemo(
    () =>
      campaign.discount_type === "percentage"
        ? `${campaign.discount_value.toLocaleString("fa-IR")}٪ تخفیف`
        : `${campaign.discount_value.toLocaleString("fa-IR")} تومان تخفیف`,
    [campaign.discount_type, campaign.discount_value],
  );

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const panel = panelRef.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    panel.style.setProperty("--sale-rotate-x", `${(0.5 - y) * 7}deg`);
    panel.style.setProperty("--sale-rotate-y", `${(x - 0.5) * 9}deg`);
    panel.style.setProperty("--sale-shine-x", `${x * 100}%`);
    panel.style.setProperty("--sale-shine-y", `${y * 100}%`);
  };

  const resetPointer = () => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.style.setProperty("--sale-rotate-x", "0deg");
    panel.style.setProperty("--sale-rotate-y", "0deg");
  };

  return (
    <section
      ref={panelRef}
      className={`sale-campaign sale-campaign--${status}`}
      aria-label={`جشنواره تخفیف ${campaign.title}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
    >
      <div className="sale-campaign__glow" aria-hidden="true" />
      <div className="sale-campaign__shine" aria-hidden="true" />
      <div className="sale-campaign__sparkles" aria-hidden="true">
        <i /><i /><i />
      </div>
      <div className="sale-campaign__head">
        <div>
          <span className="sale-campaign__badge">{campaign.badge_text}</span>
          <h3>{campaign.title}</h3>
          <p>{campaign.description || `تخفیف ویژه ${productName}`}</p>
        </div>
        <strong className="sale-campaign__discount">{discountLabel}</strong>
      </div>

      <div className="sale-campaign__prices">
        <div>
          <span>قیمت قبل</span>
          <Price
            value={originalUnitPriceToman}
            className="sale-campaign__price-old"
          />
        </div>
        <div>
          <span>قیمت جدید هر عدد</span>
          <Price
            value={discountedUnitPriceToman}
            className="sale-campaign__price-new"
          />
        </div>
        <div>
          <span>قیمت نهایی انتخاب شما</span>
          <Price
            value={discountedTotalPriceToman}
            className="sale-campaign__price-final"
          />
          <small>
            قیمت قبل:{" "}
            <Price
              value={originalTotalPriceToman}
              className="sale-campaign__price-old"
            />
          </small>
        </div>
      </div>

      <Countdown campaign={campaign} now={now} />
      <button
        type="button"
        className="sale-campaign__action"
        onClick={
          onAction ??
          (() => {
            document
              .querySelector(".customizer__add")
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          })
        }
      >
        <span>انتخاب گزینه‌ها و خرید</span>
        <b aria-hidden="true">←</b>
      </button>
    </section>
  );
}
