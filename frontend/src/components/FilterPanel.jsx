import Icon from "./Icon";

const AVAILABILITY_OPTIONS = [
  { value: "new", label: "New" },
  { value: "instock", label: "In Stock" },
  { value: "used", label: "Used" },
  { value: "outofstock", label: "Out of Stock" },
];

export default function FilterPanel({ q, setQ, f, onReset }) {
  return (
    <div className="p-5 space-y-6 border rounded-2xl border-line bg-card">
      <div>
        <label className="label" htmlFor="filter-q">
          Search
        </label>
        <div className="relative">
          <Icon
            name="search"
            className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-mute"
          />
          <input
            id="filter-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search in this list"
            className="input pl-9"
          />
        </div>
      </div>

      {/* Availability */}
      <div>
        <div className="label">Availability</div>
        <div className="space-y-2">
          {AVAILABILITY_OPTIONS.map(({ value, label }) => {
            const active = f.availability?.includes(value) ?? false;
            return (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2.5 text-sm"
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => f.toggleAvailability(value)}
                  className="w-4 h-4 accent-brand"
                />
                <span
                  className={active ? "font-semibold text-ink" : "text-mute"}
                >
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {f.allCategories.length > 1 && (
        <div>
          <div className="label">Category</div>
          <div
            className="-ml-0.5 pl-0.5 pr-1 py-0.5 space-y-2 overflow-y-auto max-h-40"
            data-lenis-prevent
          >
            {f.allCategories.map((category) => {
              const active = f.categories.includes(category);
              return (
                <label
                  key={category}
                  className="flex items-center gap-2.5 text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => f.toggleCategory(category)}
                    className="w-4 h-4 shrink-0 accent-brand"
                  />
                  <span className={active ? "font-semibold text-ink" : "text-mute"}>
                    {category}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
      <div>
        <div className="label">Price range (৳)</div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Min"
            aria-label="Minimum price"
            value={f.min}
            onChange={(e) => f.setMin(e.target.value)}
            className="input"
          />
          <span className="text-mute">–</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Max"
            aria-label="Maximum price"
            value={f.max}
            onChange={(e) => f.setMax(e.target.value)}
            className="input"
          />
        </div>
      </div>
      {f.allBrands.length > 0 && (
        <div>
          <div className="label">Brand</div>
          <div
            className="-ml-0.5 pl-0.5 pr-1 py-0.5 space-y-2 overflow-y-auto max-h-52"
            data-lenis-prevent
          >
            {f.allBrands.map((b) => {
              const active = f.brands.includes(b);
              return (
                <label
                  key={b}
                  className="flex items-center gap-2.5 text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => f.toggleBrand(b)}
                    className="w-4 h-4 shrink-0 accent-brand"
                  />
                  <span className={active ? "font-semibold text-ink" : "text-mute"}>
                    {b}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
      <button type="button" onClick={onReset} className="w-full h-10 text-sm btn-outline">
        Clear all filters
      </button>
    </div>
  );
}
