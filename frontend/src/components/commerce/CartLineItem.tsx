import { Button, Glass } from "glisse";
import { Price } from "../common/Price";
import { QuantityStepper } from "../common/QuantityStepper";
import { strings } from "../../strings";
import type {
  CatalogOptions,
  CurtainSummary,
  StoredCartItem,
  ValidatedCartLine,
} from "../../types/product";

export interface CartLineItemProps {
  item: StoredCartItem;
  product?: CurtainSummary | null;
  options: CatalogOptions;
  validated?: ValidatedCartLine | null;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

function optionName(options: CatalogOptions, group: keyof CatalogOptions, id: string): string {
  return options[group].find((option) => option.id === id)?.name_fa ?? strings.selected;
}

export function CartLineItem({
  item,
  product,
  options,
  validated,
  onQuantityChange,
  onRemove,
}: CartLineItemProps) {
  return (
    <Glass variant="regular" className="cart-line" style={{ borderRadius: 20, padding: 16 }}>
      <div className="cart-line__visual" data-glisse-backdrop="">
        <span>{product?.name_fa ?? strings.productNumber}</span>
      </div>
      <div className="cart-line__body">
        <div>
          <h2>{product?.name_fa ?? strings.productNotFound}</h2>
          <p>
            {optionName(options, "colors", item.color_id)} · {optionName(options, "patterns", item.pattern_id)} ·{" "}
            {optionName(options, "fabrics", item.fabric_id)}
          </p>
        </div>
        <div className="cart-line__bottom">
          <QuantityStepper value={item.quantity} onValueChange={onQuantityChange} />
          {validated ? (
            <div className="cart-line__price">
              {validated.discount_toman > 0 && (
                <Price
                  value={validated.original_line_total_toman}
                  className="price-old"
                />
              )}
              <Price value={validated.line_total_toman} />
            </div>
          ) : (
            <span>{strings.loading}</span>
          )}
          <Button destructive size="sm" onClick={onRemove}>
            {strings.removeItem}
          </Button>
        </div>
      </div>
    </Glass>
  );
}
