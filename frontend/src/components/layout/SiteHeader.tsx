import { Link, useLocation } from "react-router-dom";
import { useAccountStore } from "../../stores/account-store";
import { useCartStore } from "../../stores/cart-store";
import { strings } from "../../strings";
import { toPersianDigits } from "../../lib/currency";

export function SiteHeader() {
  const location = useLocation();
  const currentUser = useAccountStore((state) => state.currentUser);
  const cartCount = useCartStore((state) =>
    state.items.reduce((total, item) => total + item.quantity, 0),
  );
  const active = location.pathname.startsWith("/cart")
    ? "cart"
    : location.pathname.startsWith("/checkout") || location.pathname.startsWith("/order")
      ? "checkout"
      : location.pathname.startsWith("/store")
        ? "store"
        : "home";

  const items = [
    { id: "home", label: strings.home, href: "/" },
    { id: "store", label: strings.store, href: "/store" },
    {
      id: "cart",
      label: cartCount > 0 ? `${strings.cart} (${toPersianDigits(cartCount)})` : strings.cart,
      href: "/cart",
    },
    { id: "checkout", label: strings.checkout, href: "/checkout" },
  ];

  return (
    <header className="site-header">
      <Link className="site-brand" to="/">
        <span className="site-brand__mark" aria-hidden="true">✦</span>
        <span>
          <strong>{strings.brand}</strong>
          <small>{strings.footerText}</small>
        </span>
      </Link>
      <Link className="site-account-link" to={currentUser ? "/account" : "/login"}>
        <span aria-hidden="true">◎</span>
        <small>{currentUser ? strings.account : strings.login}</small>
      </Link>
      <nav className="site-tabbar" aria-label={strings.information}>
        {items.map((item) => (
          <Link
            key={item.id}
            className={active === item.id ? "is-active" : undefined}
            aria-current={active === item.id ? "page" : undefined}
            to={item.href}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
