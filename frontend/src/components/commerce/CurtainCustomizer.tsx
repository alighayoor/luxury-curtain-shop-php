import type { CSSProperties } from "react";
import { Button, Slider, Stepper } from "glisse";
import { Price } from "../common/Price";
import { SaleCampaignPanel } from "../product/SaleCampaignPanel";
import { strings } from "../../strings";
import type { SaleCampaign } from "../../types/campaign";
import type {
  CatalogOptions,
  CurtainDetail,
  CurtainSelection,
  ProductOptionKind,
} from "../../types/product";
import type { CurtainAdjustmentId } from "../../types/curtain";

export interface CurtainCustomizerProps {
  product: CurtainDetail;
  options: CatalogOptions;
  selection: Omit<CurtainSelection, "curtain_id">;
  quantity: number;
  unitPriceToman: number | null;
  totalPriceToman: number | null;
  originalUnitPriceToman: number | null;
  originalTotalPriceToman: number | null;
  saleCampaign: SaleCampaign | null;
  isOpen: boolean;
  adjustments: Record<CurtainAdjustmentId, number>;
  onSelectionChange: <K extends keyof Omit<CurtainSelection, "curtain_id">>(
    key: K,
    value: Omit<CurtainSelection, "curtain_id">[K],
  ) => void;
  onQuantityChange: (value: number) => void;
  onToggleOpen: () => void;
  onAdjustmentChange: (id: CurtainAdjustmentId, value: number) => void;
  onAdd: () => void;
  onSaveSelection?: () => void;
  disabled?: boolean;
}

function optionLabel(options: CatalogOptions, kind: ProductOptionKind, id: string): string {
  const group = kind === "color" ? options.colors : kind === "pattern" ? options.patterns : options.fabrics;
  return group.find((option) => option.id === id)?.name_fa ?? strings.selected;
}

export function CurtainCustomizer({
  product,
  options,
  selection,
  quantity,
  unitPriceToman,
  totalPriceToman,
  originalUnitPriceToman,
  originalTotalPriceToman,
  saleCampaign,
  isOpen,
  adjustments,
  onSelectionChange,
  onQuantityChange,
  onToggleOpen,
  onAdjustmentChange,
  onAdd,
  onSaveSelection,
  disabled = false,
}: CurtainCustomizerProps) {
  return (
    <section className="customizer" aria-label={strings.settings}>
      <div className="customizer__head">
        <div>
          <p className="eyebrow">{strings.settings}</p>
          <h2>{product.name_fa}</h2>
        </div>
        <Button variant="filled" onClick={onToggleOpen} disabled={disabled}>
          {isOpen ? strings.closeCurtain : strings.openCurtain}
        </Button>
      </div>

      {saleCampaign &&
        unitPriceToman !== null &&
        totalPriceToman !== null &&
        originalUnitPriceToman !== null &&
        originalTotalPriceToman !== null && (
          <SaleCampaignPanel
            campaign={saleCampaign}
            productName={product.name_fa}
            originalUnitPriceToman={originalUnitPriceToman}
            discountedUnitPriceToman={unitPriceToman}
            originalTotalPriceToman={originalTotalPriceToman}
            discountedTotalPriceToman={totalPriceToman}
          />
        )}

      <fieldset className="option-field">
        <legend>{strings.colorLabel}</legend>
        <div className="swatch-grid">
          {options.colors
            .filter((option) => product.compatible_color_ids.includes(option.id as never))
            .map((option) => (
              <button
                key={option.id}
                type="button"
                className={`swatch ${selection.color_id === option.id ? "is-selected" : ""}`}
                style={{ "--swatch": option.hex_value ?? "var(--color-surface)" } as CSSProperties}
                aria-label={`${strings.colorLabel} ${option.name_fa}`}
                aria-pressed={selection.color_id === option.id}
                onClick={() => onSelectionChange("color_id", option.id as never)}
              >
                <span>{option.name_fa}</span>
              </button>
            ))}
        </div>
        <p className="option-current">
          {strings.selected}: {optionLabel(options, "color", selection.color_id)}
        </p>
      </fieldset>

      <fieldset className="option-field">
        <legend>{strings.patternLabel}</legend>
        <div className="chip-grid">
          {options.patterns
            .filter((option) => product.compatible_pattern_ids.includes(option.id as never))
            .map((option) => (
              <button
                key={option.id}
                type="button"
                className={`chip ${selection.pattern_id === option.id ? "is-selected" : ""}`}
                aria-pressed={selection.pattern_id === option.id}
                onClick={() => onSelectionChange("pattern_id", option.id as never)}
              >
                {option.name_fa}
              </button>
            ))}
        </div>
        <p className="option-current">
          {strings.selected}: {optionLabel(options, "pattern", selection.pattern_id)}
        </p>
      </fieldset>

      <fieldset className="option-field">
        <legend>{strings.fabricLabel}</legend>
        <div className="fabric-grid">
          {options.fabrics
            .filter((option) => product.compatible_fabric_ids.includes(option.id as never))
            .map((option) => (
              <button
                key={option.id}
                type="button"
                className={`fabric-option ${selection.fabric_id === option.id ? "is-selected" : ""}`}
                aria-pressed={selection.fabric_id === option.id}
                onClick={() => onSelectionChange("fabric_id", option.id as never)}
              >
                <strong>{option.name_fa}</strong>
                <small>{option.description_fa}</small>
              </button>
            ))}
        </div>
      </fieldset>

      {product.adjustments.length > 0 && (
        <fieldset className="option-field">
          <legend>{strings.controlLabel}</legend>
          <div className="slider-list">
            {product.adjustments.map((controlId) => (
              <label key={controlId}>
                <span>
                  {controlId === "AdjustZebra"
                    ? strings.adjustZebra
                    : controlId === "AdjustHeight"
                      ? strings.adjustHeight
                      : controlId === "AdjustDoubleFront"
                        ? strings.adjustDoubleFront
                        : controlId === "AdjustDoubleBack"
                          ? strings.adjustDoubleBack
                          : strings.adjustGather}
                  <b>{Math.round((adjustments[controlId] ?? 0.5) * 100)}٪</b>
                </span>
                <Slider
                  aria-label={strings.controlLabel}
                  min={0}
                  max={1}
                  step={0.01}
                  value={adjustments[controlId] ?? 0.5}
                  onValueChange={(value) => onAdjustmentChange(controlId, value)}
                />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="customizer__price">
        <div>
          <span>{strings.unitPrice}</span>
          {unitPriceToman === null ? (
            <b>{strings.loading}</b>
          ) : (
            <div className="customizer__price-value">
              {saleCampaign && originalUnitPriceToman !== null && (
                <Price value={originalUnitPriceToman} className="price-old" />
              )}
              <Price value={unitPriceToman} />
            </div>
          )}
        </div>
        <div>
          <span>{strings.finalPrice}</span>
          {totalPriceToman === null ? (
            <b>{strings.loading}</b>
          ) : (
            <div className="customizer__price-value">
              {saleCampaign && originalTotalPriceToman !== null && (
                <Price value={originalTotalPriceToman} className="price-old" />
              )}
              <Price value={totalPriceToman} />
            </div>
          )}
        </div>
      </div>

      <div className="customizer__add">
        <Stepper
          aria-label={strings.quantity}
          value={quantity}
          onValueChange={onQuantityChange}
          min={1}
          max={10}
          disabled={disabled}
        />
        <div className="customizer__add-actions">
          <Button
            variant="filled"
            size="lg"
            onClick={onAdd}
            loading={disabled}
            disabled={disabled}
          >
            {strings.addToCart}
          </Button>
          {onSaveSelection && (
            <Button variant="glass" size="lg" onClick={onSaveSelection}>
              {strings.saveForLater}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
