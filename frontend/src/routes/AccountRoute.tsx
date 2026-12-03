import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Glass } from "glisse";
import { AddressForm, type AddressFormValue } from "../components/account/AddressForm";
import { Price } from "../components/common/Price";
import { demoCatalogOptions } from "../data/demo-catalog";
import { formatPersianDate } from "../lib/persian-date";
import {
  listAddresses,
  listPurchases,
  listSavedSelections,
  removeAddress,
  removeSavedSelection,
  saveAddress,
  shippingMethodLabel,
  updateAddress,
  updateProfile,
} from "../lib/account-storage";
import { useAccountStore } from "../stores/account-store";
import { useCartStore } from "../stores/cart-store";
import { useUiStore } from "../stores/ui-store";
import { strings } from "../strings";
import type {
  CustomerAddress,
  PurchaseRecord,
  PurchaseStatus,
  SavedSelection,
} from "../types/account";

const sectionLabels: Record<string, string> = {
  overview: strings.accountOverview,
  profile: strings.accountProfile,
  addresses: strings.accountAddresses,
  orders: strings.accountOrders,
  saved: strings.accountSaved,
};

function purchaseStatus(status: PurchaseStatus): string {
  return {
    pending_payment: strings.orderStatusPending,
    paid: strings.orderStatusPaid,
    failed: strings.orderStatusFailed,
    processing: strings.orderStatusProcessing,
    shipped: strings.orderStatusShipped,
    delivered: strings.orderStatusDelivered,
  }[status];
}

export default function AccountRoute() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useAccountStore((state) => state.currentUser);
  const refresh = useAccountStore((state) => state.refresh);
  const logout = useAccountStore((state) => state.logout);
  const addCartItem = useCartStore((state) => state.addItem);
  const showToast = useUiStore((state) => state.showToast);
  const section = searchParams.get("section") ?? "overview";
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [savedSelections, setSavedSelections] = useState<SavedSelection[]>([]);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [revision, setRevision] = useState(0);
  const [profile, setProfile] = useState({ full_name: "", phone: "", email: "" });
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) {
      navigate(`/login?next=${encodeURIComponent(`/account?section=${section}`)}`, { replace: true });
      return;
    }
    setProfile({
      full_name: currentUser.full_name,
      phone: currentUser.phone,
      email: currentUser.email,
    });
    setAddresses(listAddresses(currentUser.id));
    setPurchases(listPurchases(currentUser.id));
    setSavedSelections(listSavedSelections(currentUser.id));
  }, [currentUser, navigate, revision, section]);

  const defaultAddress = useMemo(
    () => addresses.find((address) => address.is_default) ?? addresses[0] ?? null,
    [addresses],
  );

  if (!currentUser) return null;

  const changeSection = (nextSection: string) => {
    setSearchParams({ section: nextSection });
  };

  const handleProfileSave = () => {
    try {
      updateProfile(currentUser.id, profile);
      refresh();
      setProfileError(null);
      showToast(strings.profileSaved, "success");
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : strings.unexpectedError);
    }
  };

  const handleAddressSubmit = (value: AddressFormValue) => {
    if (editingAddress) updateAddress(editingAddress.id, value);
    else saveAddress(currentUser.id, value);
    setShowAddressForm(false);
    setEditingAddress(null);
    setRevision((current) => current + 1);
    showToast(strings.savedAddress, "success");
  };

  const handleAddSavedToCart = (selection: SavedSelection) => {
    addCartItem({
      curtain_id: selection.curtain_id,
      color_id: selection.color_id as never,
      pattern_id: selection.pattern_id as never,
      fabric_id: selection.fabric_id as never,
      quantity: selection.quantity,
    });
    navigate("/cart");
  };

  return (
    <div className="commerce-page account-page">
      <header className="page-heading account-heading">
        <div>
          <p className="eyebrow">{strings.account}</p>
          <h1>{sectionLabels[section] ?? strings.accountOverview}</h1>
          <p>{currentUser.full_name} عزیز، خوش آمدید.</p>
        </div>
        <Button variant="glass" onClick={() => {
          logout();
          navigate("/");
        }}>
          {strings.logout}
        </Button>
      </header>

      <div className="account-layout">
        <aside className="account-nav" aria-label={strings.account}>
          {Object.entries(sectionLabels).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={section === key ? "is-active" : ""}
              onClick={() => changeSection(key)}
            >
              {label}
            </button>
          ))}
        </aside>

        <div className="account-content">
          {section === "overview" && (
            <div className="account-overview">
              <Glass variant="regular" className="account-summary" style={{ borderRadius: 22, padding: 24 }}>
                <p className="eyebrow">{strings.accountOverview}</p>
                <h2>{currentUser.full_name}</h2>
                <p>{currentUser.phone}</p>
                <div className="account-stats">
                  <div><b>{purchases.length}</b><span>{strings.accountOrders}</span></div>
                  <div><b>{savedSelections.length}</b><span>{strings.accountSaved}</span></div>
                  <div><b>{addresses.length}</b><span>{strings.accountAddresses}</span></div>
                </div>
              </Glass>
              <Glass variant="regular" className="account-summary" style={{ borderRadius: 22, padding: 24 }}>
                <p className="eyebrow">{strings.defaultAddress}</p>
                {defaultAddress ? (
                  <>
                    <h2>{defaultAddress.label}</h2>
                    <p>{defaultAddress.recipient_name} — {defaultAddress.city}</p>
                    <p>{defaultAddress.address_line}</p>
                    <small>{shippingMethodLabel(defaultAddress.shipping_method)}</small>
                  </>
                ) : (
                  <p>{strings.adminNoData}</p>
                )}
                <Button variant="glass" onClick={() => changeSection("addresses")}>{strings.addAddress}</Button>
              </Glass>
            </div>
          )}

          {section === "profile" && (
            <Glass variant="regular" className="account-panel" style={{ borderRadius: 22, padding: 26 }}>
              <p className="eyebrow">{strings.accountProfile}</p>
              <div className="form-field">
                <label htmlFor="profile-name">{strings.fullName}</label>
                <input id="profile-name" value={profile.full_name} onChange={(event) => setProfile((current) => ({ ...current, full_name: event.target.value }))} />
              </div>
              <div className="admin-form__row">
                <div className="form-field">
                  <label htmlFor="profile-phone">{strings.customerPhone}</label>
                  <input id="profile-phone" value={profile.phone} onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))} />
                </div>
                <div className="form-field">
                  <label htmlFor="profile-email">{strings.email}</label>
                  <input id="profile-email" type="email" value={profile.email} onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))} />
                </div>
              </div>
              {profileError && <div className="notice notice--error" role="alert">{profileError}</div>}
              <Button variant="filled" onClick={handleProfileSave}>{strings.editProfile}</Button>
            </Glass>
          )}

          {section === "addresses" && (
            <div className="account-stack">
              <div className="account-section-head">
                <div>
                  <p className="eyebrow">{strings.accountAddresses}</p>
                  <h2>{strings.shippingDetails}</h2>
                </div>
                {!showAddressForm && (
                  <Button variant="filled" onClick={() => {
                    setEditingAddress(null);
                    setShowAddressForm(true);
                  }}>
                    {strings.addAddress}
                  </Button>
                )}
              </div>
              {showAddressForm && (
                <Glass variant="regular" className="account-panel" style={{ borderRadius: 22, padding: 24 }}>
                  <AddressForm
                    initial={editingAddress ?? undefined}
                    onSubmit={handleAddressSubmit}
                    onCancel={() => {
                      setShowAddressForm(false);
                      setEditingAddress(null);
                    }}
                  />
                </Glass>
              )}
              {addresses.length === 0 && !showAddressForm && <div className="empty-state"><p>{strings.adminNoData}</p></div>}
              {addresses.map((address) => (
                <Glass key={address.id} variant="regular" className="address-card" style={{ borderRadius: 20, padding: 22 }}>
                  <div>
                    <strong>{address.label}</strong>
                    {address.is_default && <span className="status-chip">{strings.defaultAddress}</span>}
                  </div>
                  <p>{address.recipient_name} — {address.phone}</p>
                  <p>{address.province}، {address.city}، {address.address_line}</p>
                  <small>{strings.postalCode}: {address.postal_code} | {shippingMethodLabel(address.shipping_method)}</small>
                  <div className="address-actions">
                    <Button size="sm" variant="glass" onClick={() => {
                      setEditingAddress(address);
                      setShowAddressForm(true);
                    }}>{strings.editAddress}</Button>
                    <Button size="sm" variant="glass" onClick={() => {
                      updateAddress(address.id, { is_default: true });
                      setRevision((current) => current + 1);
                    }}>{strings.defaultAddress}</Button>
                    <Button size="sm" onClick={() => {
                      removeAddress(address.id);
                      setRevision((current) => current + 1);
                    }}>{strings.deleteAddress}</Button>
                  </div>
                </Glass>
              ))}
            </div>
          )}

          {section === "saved" && (
            <div className="account-stack">
              <div className="account-section-head">
                <div>
                  <p className="eyebrow">{strings.accountSaved}</p>
                  <h2>{strings.saveForLater}</h2>
                </div>
              </div>
              {savedSelections.length === 0 && <div className="empty-state"><p>{strings.savedSelectionsEmpty}</p></div>}
              {savedSelections.map((selection) => (
                <Glass key={selection.id} variant="regular" className="saved-card" style={{ borderRadius: 20, padding: 22 }}>
                  <div>
                    <strong>{selection.name}</strong>
                    <small>{formatPersianDate(selection.created_at)}</small>
                  </div>
                  <p>{strings.quantity}: {selection.quantity}</p>
                  <p>
                    {strings.colorLabel}: {demoCatalogOptions.colors.find((option) => option.id === selection.color_id)?.name_fa ?? "—"}
                    {" | "}{strings.patternLabel}: {demoCatalogOptions.patterns.find((option) => option.id === selection.pattern_id)?.name_fa ?? "—"}
                    {" | "}{strings.fabricLabel}: {demoCatalogOptions.fabrics.find((option) => option.id === selection.fabric_id)?.name_fa ?? "—"}
                  </p>
                  <div className="address-actions">
                    <Button size="sm" variant="filled" onClick={() => handleAddSavedToCart(selection)}>{strings.addToCart}</Button>
                    <Button size="sm" onClick={() => {
                      removeSavedSelection(selection.id);
                      setRevision((current) => current + 1);
                    }}>{strings.removeItem}</Button>
                  </div>
                </Glass>
              ))}
            </div>
          )}

          {section === "orders" && (
            <div className="account-stack">
              <div className="account-section-head">
                <div>
                  <p className="eyebrow">{strings.accountOrders}</p>
                  <h2>{strings.orderItems}</h2>
                </div>
              </div>
              {purchases.length === 0 && <div className="empty-state"><p>{strings.adminNoData}</p></div>}
              {purchases.map((purchase) => (
                <Glass key={purchase.id} variant="regular" className="order-card" style={{ borderRadius: 20, padding: 22 }}>
                  <div className="order-card__head">
                    <div>
                      <strong>{purchase.tracking_code}</strong>
                      <small>{formatPersianDate(purchase.created_at)}</small>
                    </div>
                    <span className={`status-chip status-chip--${purchase.status}`}>{purchaseStatus(purchase.status)}</span>
                  </div>
                  <p>{purchase.items.length} {strings.orderItems}</p>
                  <div className="order-card__bottom">
                    <span>{shippingMethodLabel(purchase.shipping_method)}</span>
                    <Price value={purchase.total_toman} />
                  </div>
                </Glass>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
