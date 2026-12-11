import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useCartContext } from "../context/CartContext";
import { CATEGORIES } from "../data/categories";
import { categoryImages } from "../assets/images";
import { money } from "../utils/format";
import Icon from "../components/Icon";

const COMPONENT_SLOTS = [
  ...CATEGORIES.map((c) => ({
    key: c.name,
    label: c.name,
    slug: c.slug,
    required: ["Processors", "Motherboards", "Memory", "Storage", "Power Supplies"].includes(c.name),
  })),
  { key: "Audio", label: "Audio", slug: "audio", required: false },
  { key: "Others", label: "Others", slug: "others", required: false },
];

export default function BuildPC() {
  const { products, pcBuild, removeBuildPart, clearPcBuild } = useStore();
  const { add, openCart } = useCartContext();
  const navigate = useNavigate();

  const [addedNotice, setAddedNotice] = useState(false);

  const selectedItems = useMemo(
    () => COMPONENT_SLOTS.map((s) => pcBuild[s.key]).filter(Boolean),
    [pcBuild]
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

  const handleChooseSlot = (slot) => {
    navigate(`/category/${slot.slug}?builder=${encodeURIComponent(slot.key)}`);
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
            Pick compatible hardware from each category and add your full custom rig to cart in one click.
          </p>
        </div>

        {selectedItems.length > 0 && (
          <button
            onClick={() => {
              clearPcBuild();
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
            const chosen = pcBuild[slot.key];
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
                      onClick={() => handleChooseSlot(slot)}
                      className={chosen ? "btn-outline h-9 px-3 text-xs" : "btn-primary h-9 px-4 text-xs"}
                    >
                      {chosen ? "Change" : "Select"}
                    </button>
                    {chosen && (
                      <button
                        onClick={() => {
                          removeBuildPart(slot.key);
                          setAddedNotice(false);
                        }}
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
              <span>Every custom build includes 12 months official warranty and free express shipping over ৳150.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
