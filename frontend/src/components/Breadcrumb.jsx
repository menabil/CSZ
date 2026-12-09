import { Link, useLocation } from "react-router-dom";

const LABELS = {
  shop: "Shop",
  categories: "Categories",
  category: "Category",
  "build-pc": "Build PC",
  about: "About",
  contact: "Contact",
  checkout: "Checkout",
  account: "Account",
  product: "Product",
};

export default function Breadcrumb() {
  const { pathname } = useLocation();
  if (pathname === "/") return null;

  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((seg, idx) => {
    const to = "/" + segments.slice(0, idx + 1).join("/");
    const label =
      LABELS[seg] ||
      decodeURIComponent(seg)
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
    return { to, label };
  });

  return (
    <nav aria-label="Breadcrumb" className="border-b border-line/60 bg-tile/40">
      <div className="container-x flex flex-wrap items-center gap-1.5 py-2.5 text-xs text-mute">
        <Link to="/" className="hover:text-ink transition-colors">
          Home
        </Link>
        {crumbs.map((c, idx) => {
          const isLast = idx === crumbs.length - 1;
          return (
            <span key={c.to} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">/</span>
              {isLast ? (
                <span className="font-medium text-ink truncate max-w-[200px] sm:max-w-xs">{c.label}</span>
              ) : (
                <Link to={c.to} className="hover:text-ink transition-colors">
                  {c.label}
                </Link>
              )}
            </span>
          );
        })}
      </div>
    </nav>
  );
}
