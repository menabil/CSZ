import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { CATEGORIES, SORT_OPTIONS, categorySlug } from "../data/categories";
import useProductFilter from "../hooks/useProductFilter";
import FilterPanel from "../components/FilterPanel";
import ProductGrid from "../components/ProductGrid";
import Icon from "../components/Icon";
import NotFound from "./NotFound";

// Used for both /shop and /category/:slug
export default function Shop() {
  const { slug } = useParams();
  return <ShopView key={slug || "all"} slug={slug} />;
}

function ShopView({ slug }) {
  const { products, loading, pcBuild, selectBuildPart } = useStore();
  const navigate = useNavigate();
  const category = useMemo(() => {
    if (!slug) return null;
    if (slug === "others") return { name: "Others", slug: "others" };
    if (slug === "audio") return { name: "Audio", slug: "audio" };
    const predefined = CATEGORIES.find((item) => item.slug === slug);
    if (predefined) return predefined;
    const product = products.find((item) => categorySlug(item.category) === slug);
    return product ? { name: product.category, slug } : null;
  }, [slug, products]);
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const builderSlot = params.get("builder") || "";
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const ITEMS_PER_PAGE = 12;

  const base = useMemo(() => {
    if (!category) return products;
    if (category.slug === "others") {
      const excluded = new Set([...CATEGORIES.map((c) => c.slug), "audio"]);
      return products.filter((p) => !excluded.has(categorySlug(p.category)));
    }
    return products.filter((p) => categorySlug(p.category) === category.slug);
  }, [category, products]);
  const f = useProductFilter(base, q);

  if (slug && !category) return <NotFound />;

  const setQ = (value) => {
    const next = {};
    if (value) next.q = value;
    if (builderSlot) next.builder = builderSlot;
    setParams(next, { replace: true });
  };
  const reset = () => {
    f.reset();
    setParams(builderSlot ? { builder: builderSlot } : {}, { replace: true });
  };
  const activeCount = f.activeCount + (q ? 1 : 0);

  const handleSelectForBuild = (product) => {
    const targetSlot = builderSlot || product.category;
    selectBuildPart(targetSlot, product);
    navigate("/build-pc");
  };

  const selectedBuildProduct = builderSlot ? pcBuild[builderSlot] : null;
  const selectedBuildId = selectedBuildProduct ? (selectedBuildProduct._id || selectedBuildProduct.id) : null;

  return (
    <div className="container-x py-8">
      {builderSlot && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-brand/30 bg-brand/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-onbrand">
              <Icon name="chip" className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-ink">
                Selecting {builderSlot} for your PC Build
              </div>
              <div className="text-xs text-mute">
                Click &ldquo;Select&rdquo; on any product below to add it to your build.
              </div>
            </div>
          </div>
          <Link to="/build-pc" className="btn-outline h-9 px-4 text-xs font-semibold self-start sm:self-auto">
            Back to Build PC
          </Link>
        </div>
      )}
      <nav className="text-sm text-mute" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink">Home</Link> / <Link to="/shop" className="hover:text-ink">Shop</Link>
        {category && <> / <span className="text-ink">{category.name}</span></>}
      </nav>
      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{category ? category.name : q ? `Results for “${q}”` : "All products"}</h1>
          <p className="mt-1 text-sm text-mute" aria-live="polite">{f.list.length} {f.list.length === 1 ? "product" : "products"}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowFilters(!showFilters)} className="btn-outline h-10 px-4 text-sm lg:hidden" aria-expanded={showFilters}>
            <Icon name="filter" className="h-4 w-4" /> Filters{activeCount > 0 && ` (${activeCount})`}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only sm:not-sr-only text-mute">Sort by</span>
            <select value={f.sort} onChange={(e) => f.setSort(e.target.value)} className="input h-10 w-auto">
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start">
        <aside className={`${showFilters ? "block" : "hidden"} lg:block`}>
          <div className="lg:sticky lg:top-24"><FilterPanel q={q} setQ={setQ} f={f} onReset={reset} /></div>
        </aside>
        <div className="min-w-0">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: ITEMS_PER_PAGE }, (_, i) => (
                <div key={i} className="card flex flex-col overflow-hidden p-4 animate-pulse">
                  <div className="aspect-[4/3] w-full rounded-xl bg-tile" />
                  <div className="mt-4 h-3 w-1/3 rounded bg-tile" />
                  <div className="mt-2 h-4 w-3/4 rounded bg-tile" />
                  <div className="mt-3 h-3 w-1/4 rounded bg-tile" />
                  <div className="mt-6 flex items-center justify-between">
                    <div className="h-5 w-20 rounded bg-tile" />
                    <div className="h-10 w-16 rounded-xl bg-tile" />
                  </div>
                </div>
              ))}
            </div>
          ) : (() => {
            const excludedCategories = new Set([...CATEGORIES.map((c) => c.name.toLowerCase()), "audio"]);
            const displayList =
              slug === "others"
                ? f.list.filter((p) => !excludedCategories.has((p.category || "").toLowerCase()))
                : f.list;
            const totalPages = Math.max(1, Math.ceil(displayList.length / ITEMS_PER_PAGE));
            const safePage = Math.min(page, totalPages);
            const paginatedProducts = displayList.slice(
              (safePage - 1) * ITEMS_PER_PAGE,
              safePage * ITEMS_PER_PAGE
            );
            const goToPage = (nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: "smooth" });
            };
            return (
              <>
                <ProductGrid
                  products={paginatedProducts}
                  onReset={reset}
                  cols="xl:grid-cols-3"
                  onSelectBuildPart={builderSlot ? handleSelectForBuild : undefined}
                  selectedBuildId={selectedBuildId}
                />
                {totalPages > 1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToPage(safePage - 1)}
                      disabled={safePage <= 1}
                      className="btn-outline h-9 px-3 text-sm disabled:opacity-40"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => goToPage(p)}
                        className={`h-9 min-w-[36px] rounded-lg px-3 text-sm font-medium transition ${
                          p === safePage
                            ? "bg-brand text-onbrand shadow-soft"
                            : "border border-line bg-card text-ink hover:bg-tile"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => goToPage(safePage + 1)}
                      disabled={safePage >= totalPages}
                      className="btn-outline h-9 px-3 text-sm disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
