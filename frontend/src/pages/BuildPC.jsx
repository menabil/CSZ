import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useCartContext } from "../context/CartContext";
import { CATEGORIES } from "../data/categories";
import { categoryImages } from "../assets/images";
import { money } from "../utils/format";
import Icon from "../components/Icon";

const COMPONENT_SLOTS = CATEGORIES.map((c) => ({
  key: c.name,
  label: c.name,
  slug: c.slug,
  required: ["Processors", "Motherboards", "Memory", "Storage", "Power Supplies"].includes(c.name),
}));

export default function BuildPC() {
  const { products } = useStore();
  const { add, openCart } = useCartContext();
  const navigate = useNavigate();

  const [selected, setSelected] = useState({});
  const [activeSlot, setActiveSlot] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [addedNotice, setAddedNotice] = useState(false);

  const selectedItems = useMemo(
    () => COMPONENT_SLOTS.map((s) => selected[s.key]).filter(Boolean),
    [selected]
  );

  const totalPrice = useMemo(
    () => selectedItems.reduce((sum, p) => sum + Number(p.price || 0), 0),
    [selectedItems]
  );

  const totalSavings = useMemo(
    () =>
      selectedItems.reduce(
        (sum, p) => sum + (p.oldPrice && p.oldPrice > p.price ? p.oldPrice - p.price : 0),
        0
      ),
    [selectedItems]
  );

  const slotProducts = useMemo(() => {
    if (!activeSlot) return [];
    const q = searchTerm.trim().toLowerCase();
    return products
      .filter((p) => p.category === activeSlot)
      .filter(
        (p) =>
          !q ||
          p.name?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.spec?.toLowerCase().includes(q)
      )
      .sort((a, b) => (b.stock > 0 ? 1 : 0) - (a.stock > 0 ? 1 : 0));
  }, [activeSlot, products, searchTerm]);

  const handleSelectPart = (slotKey, product) => {
    setSelected((prev) => ({ ...prev, [slotKey]: product }));
    setActiveSlot(null);
    setSearchTerm("");
    setAddedNotice(false);
  };

  const handleRemovePart = (slotKey) => {
    setSelected((prev) => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
    setAddedNotice(false);
  };

  const handleAddAllToCart = () => {
    if (selectedItems.length === 0) return;
    selectedItems.forEach((item) => add(item, 1));
    setAddedNotice(true);
    openCart();
  };

  const handleBuyBuild = () => {
    if (selectedItems.length === 0) return;
    selectedItems.forEach((item) => add(item, 1));
    navigate("/checkout");
  };

  return (
    <div className="container-x py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
            <Icon name="chip" className="h-3.5 w-3.5" />
            <span>Custom PC Builder</span>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Build Your PC</h1>
          <p className="mt-1 text-sm text-mute">
            Pick compatible hardware from our live catalog and add your full custom rig to cart in one click.
          </p>
        </div>

        {selectedItems.length > 0 && (
          <button
            onClick={() => {
              setSelected({});
              setAddedNotice(false);
            }}
            className="btn-outline h-10 px-4 text-xs font-semibold self-start sm:self-auto"
          >
            Clear All ({selectedItems.length})
          </button>
        )}
      </div>

      {/* Main Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Component Slots */}
        <div className="space-y-3 lg:col-span-8">
          {COMPONENT_SLOTS.map((slot) => {
            const chosen = selected[slot.key];
            const availableCount = products.filter(
              (p) => p.category === slot.key && p.stock > 0
            ).length;

            return (
              <div
                key={slot.key}
                className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-tile p-1.5">
                    <img
                      src={chosen?.image || categoryImages[slot.key]}
                      alt={chosen?.name || slot.label}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-mute">
                        {slot.label}
                      </span>
                      {slot.required && (
                        <span className="rounded bg-tile px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                          Core
                        </span>
                      )}
                    </div>
                    {chosen ? (
                      <>
                        <Link
                          to={`/product/${chosen.id || chosen._id}`}
                          className="mt-0.5 block truncate font-semibold text-ink hover:text-brand"
                        >
                          {chosen.name}
                        </Link>
                        <div className="truncate text-xs text-mute">
                          {chosen.brand} • {chosen.spec}
                        </div>
                      </>
                    ) : (
                      <div className="mt-0.5 text-sm text-mute">
                        No {slot.label.toLowerCase()} selected ({availableCount} in stock)
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                  {chosen && (
                    <div className="text-right">
                      <div className="font-bold text-ink">{money(chosen.price)}</div>
                      {chosen.oldPrice && chosen.oldPrice > chosen.price && (
                        <div className="text-xs text-mute line-through">
                          {money(chosen.oldPrice)}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setActiveSlot(slot.key);
                        setSearchTerm("");
                      }}
                      className={chosen ? "btn-outline h-9 px-3 text-xs" : "btn-primary h-9 px-4 text-xs"}
                    >
                      {chosen ? "Change" : `+ Choose`}
                    </button>
                    {chosen && (
                      <button
                        onClick={() => handleRemovePart(slot.key)}
                        className="btn-outline h-9 w-9 px-0 text-mute hover:text-red-500"
                        aria-label={`Remove ${slot.label}`}
                        title="Remove component"
                      >
                        <Icon name="x" className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky Build Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-line bg-card p-6 shadow-soft">
            <h2 className="text-lg font-bold">Build Summary</h2>
            <p className="mt-1 text-xs text-mute">
              {selectedItems.length} of {COMPONENT_SLOTS.length} components selected
            </p>

            {/* Progress Bar */}
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-tile">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${(selectedItems.length / COMPONENT_SLOTS.length) * 100}%` }}
              />
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-mute">Selected parts</dt>
                <dd className="font-medium">{selectedItems.length}</dd>
              </div>
              {totalSavings > 0 && (
                <div className="flex justify-between text-green-600 dark:text-green-400">
                  <dt>Bundle savings</dt>
                  <dd className="font-semibold">-{money(totalSavings)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-3 text-base font-bold">
                <dt>Estimated Total</dt>
                <dd className="text-xl text-brand">{money(totalPrice)}</dd>
              </div>
            </dl>

            <div className="mt-6 space-y-2.5">
              <button
                onClick={handleAddAllToCart}
                disabled={selectedItems.length === 0}
                className="btn-primary h-11 w-full text-sm gap-2"
              >
                <Icon name="cart" className="h-4 w-4" />
                <span>Add Build to Cart</span>
              </button>
              <button
                onClick={handleBuyBuild}
                disabled={selectedItems.length === 0}
                className="btn-outline h-11 w-full text-sm"
              >
                Buy Now (Checkout)
              </button>
            </div>

            {addedNotice && (
              <div className="mt-3 rounded-xl bg-green-500/10 px-3 py-2 text-xs font-medium text-green-600 dark:text-green-400">
                All selected parts have been added to your cart!
              </div>
            )}

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-tile/60 p-3 text-xs text-mute">
              <Icon name="shield" className="h-4 w-4 shrink-0 text-brand mt-0.5" />
              <span>Every custom build includes 12 months official warranty and free express shipping over $150.</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Component Picker Modal */}
      {activeSlot && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
          <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl border border-line bg-card shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h3 className="text-lg font-bold">Select {activeSlot}</h3>
                <p className="text-xs text-mute">Choose a component from available inventory</p>
              </div>
              <button
                onClick={() => setActiveSlot(null)}
                className="grid h-9 w-9 place-items-center rounded-lg text-mute hover:bg-tile hover:text-ink"
                aria-label="Close selector"
              >
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-line px-6 py-3">
              <div className="relative">
                <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Search ${activeSlot.toLowerCase()} by name, brand, or spec…`}
                  className="input h-10 pl-9 text-sm"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {slotProducts.length === 0 ? (
                <div className="py-12 text-center text-sm text-mute">
                  No matching {activeSlot.toLowerCase()} found.
                </div>
              ) : (
                slotProducts.map((p) => {
                  const out = p.stock === 0;
                  const isChosen =
                    selected[activeSlot] &&
                    String(selected[activeSlot].id || selected[activeSlot]._id) ===
                      String(p.id || p._id);

                  return (
                    <div
                      key={p.id || p._id}
                      className={`flex items-center justify-between gap-4 rounded-2xl border p-3 transition ${
                        isChosen
                          ? "border-brand bg-brand/5"
                          : "border-line bg-page/40 hover:border-brand/50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.image || categoryImages[p.category]}
                          alt={p.name}
                          className="h-12 w-12 shrink-0 rounded-xl bg-tile object-contain p-1"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-ink">{p.name}</div>
                          <div className="truncate text-xs text-mute">
                            {p.brand} • {p.spec}
                          </div>
                          <div className={`mt-0.5 text-[11px] font-medium ${out ? "text-accent" : "text-green-600 dark:text-green-400"}`}>
                            {out ? "Out of stock" : `${p.stock} in stock`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="text-sm font-bold">{money(p.price)}</div>
                          {p.oldPrice && p.oldPrice > p.price && (
                            <div className="text-xs text-mute line-through">
                              {money(p.oldPrice)}
                            </div>
                          )}
                        </div>
                        <button
                          disabled={out}
                          onClick={() => handleSelectPart(activeSlot, p)}
                          className="btn-primary h-9 px-4 text-xs"
                        >
                          {isChosen ? "Selected" : "Select"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
