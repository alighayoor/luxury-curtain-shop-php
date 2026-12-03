import { useState, type FormEvent } from "react";
import { Button } from "glisse";
import { strings } from "../../strings";
import { isValidIranianPhone, normalizePersianDigits } from "../../lib/validation";
import type { CustomerAddress, ShippingMethod } from "../../types/account";

export interface AddressFormValue {
  label: string;
  recipient_name: string;
  phone: string;
  province: string;
  city: string;
  address_line: string;
  postal_code: string;
  building_number: string;
  unit: string;
  shipping_method: ShippingMethod;
  is_default: boolean;
}

interface AddressFormProps {
  initial?: CustomerAddress | undefined;
  onSubmit: (value: AddressFormValue) => void;
  onCancel?: (() => void) | undefined;
}

const emptyValue: AddressFormValue = {
  label: "خانه",
  recipient_name: "",
  phone: "",
  province: "",
  city: "",
  address_line: "",
  postal_code: "",
  building_number: "",
  unit: "",
  shipping_method: "post",
  is_default: true,
};

export function AddressForm({ initial, onSubmit, onCancel }: AddressFormProps) {
  const [value, setValue] = useState<AddressFormValue>(() =>
    initial
      ? {
          label: initial.label,
          recipient_name: initial.recipient_name,
          phone: initial.phone,
          province: initial.province,
          city: initial.city,
          address_line: initial.address_line,
          postal_code: initial.postal_code,
          building_number: initial.building_number,
          unit: initial.unit,
          shipping_method: initial.shipping_method,
          is_default: initial.is_default,
        }
      : emptyValue,
  );
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof AddressFormValue, next: string | boolean) => {
    setValue((current) => ({ ...current, [key]: next }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const postalCode = normalizePersianDigits(value.postal_code).replace(/[\s-]/g, "");
    if (
      value.label.trim().length < 2 ||
      value.recipient_name.trim().length < 3 ||
      !isValidIranianPhone(value.phone) ||
      value.province.trim().length < 2 ||
      value.city.trim().length < 2 ||
      value.address_line.trim().length < 10 ||
      !/^\d{10}$/.test(postalCode)
    ) {
      setError(strings.adminConfigInvalid);
      return;
    }
    setError(null);
    onSubmit(value);
  };

  return (
    <form className="address-form" onSubmit={handleSubmit}>
      <div className="admin-form__row">
        <div className="form-field">
          <label htmlFor="address-label">{strings.addressLabel}</label>
          <input id="address-label" value={value.label} onChange={(event) => update("label", event.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="address-recipient">{strings.recipientName}</label>
          <input id="address-recipient" value={value.recipient_name} onChange={(event) => update("recipient_name", event.target.value)} />
        </div>
      </div>
      <div className="admin-form__row">
        <div className="form-field">
          <label htmlFor="address-phone">{strings.customerPhone}</label>
          <input id="address-phone" inputMode="tel" value={value.phone} onChange={(event) => update("phone", event.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="address-postal">{strings.postalCode}</label>
          <input id="address-postal" inputMode="numeric" value={value.postal_code} onChange={(event) => update("postal_code", event.target.value)} />
        </div>
      </div>
      <div className="admin-form__row">
        <div className="form-field">
          <label htmlFor="address-province">{strings.province}</label>
          <input id="address-province" value={value.province} onChange={(event) => update("province", event.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="address-city">{strings.city}</label>
          <input id="address-city" value={value.city} onChange={(event) => update("city", event.target.value)} />
        </div>
      </div>
      <div className="form-field">
        <label htmlFor="address-line">{strings.addressLine}</label>
        <textarea id="address-line" rows={3} value={value.address_line} onChange={(event) => update("address_line", event.target.value)} />
      </div>
      <div className="admin-form__row">
        <div className="form-field">
          <label htmlFor="address-building">{strings.buildingNumber}</label>
          <input id="address-building" value={value.building_number} onChange={(event) => update("building_number", event.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="address-unit">{strings.unit}</label>
          <input id="address-unit" value={value.unit} onChange={(event) => update("unit", event.target.value)} />
        </div>
      </div>
      <div className="form-field">
        <label htmlFor="address-shipping">{strings.shippingMethod}</label>
        <select id="address-shipping" value={value.shipping_method} onChange={(event) => update("shipping_method", event.target.value as ShippingMethod)}>
          <option value="post">{strings.shippingPost}</option>
          <option value="tipax">{strings.shippingTipax}</option>
          <option value="courier">{strings.shippingCourier}</option>
          <option value="pickup">{strings.shippingPickup}</option>
        </select>
      </div>
      <label className="admin-toggle">
        <input type="checkbox" checked={value.is_default} onChange={(event) => update("is_default", event.target.checked)} />
        <span>{strings.defaultAddress}</span>
      </label>
      {error && <div className="notice notice--error" role="alert">{error}</div>}
      <div className="admin-actions">
        <Button variant="filled" type="submit">{strings.saveAddress}</Button>
        {onCancel && <Button type="button" onClick={onCancel}>{strings.close}</Button>}
      </div>
    </form>
  );
}
