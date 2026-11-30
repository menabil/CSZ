import Icon from "./Icon";

const AVAILABILITY_OPTIONS = [
  { value: "new",        label: "New",          dot: "bg-emerald-500" },
  { value: "instock",    label: "In Stock",      dot: "bg-brand" },
  { value: "used",       label: "Used",          dot: "bg-amber-500" },
  { value: "outofstock", label: "Out of Stock",  dot: "bg-red-500" },
];

export default function FilterPanel({ q, setQ, f, onReset }) {
  return (
    <div className="space-y-6 rounded-2xl border border-line bg-card p-5">
      <div>
        <label className="label" htmlFor="filter-q">Search</label>
        <div className="relative">
          <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input id="filter-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search in this list" className="input pl-9" />
        </div>
      </div>

      {/* Availability */}
      <div>
        <div className="label">Availability</div>
        <div className="space-y-2">
          {AVAILABILITY_OPTIONS.map(({ value, label, dot }) => {
            const active = f.availability.includes(value);
            return (
              <label key={value} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => f.toggleAvailability(value)}
                  className="h-4 w-4 accent-brand"
                />
                <span className={`h-2 w-2 rounded-full ${dot}`} />
                <span className={active ? "font-semibold text-ink" : "text-mute"}>{label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {f.allCategories.length > 1 && (
        <div>
          <div className="label">Category</div>
          <div className="max-h-40 space-y-2 overflow-y-auto pr-1" data-lenis-prevent>
            {f.allCategories.map((category) => (
              <label key={category} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={f.categories.includes(category)}
                  onChange={() => f.toggleCategory(category)}
                  className="h-4 w-4 accent-brand"
                />
                {category}
              </label>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="label">Price range (৳)</div>
        <div className="flex items-center gap-2">
          <input type="number" min="0" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={f.min} onChange={(e) => f.setMin(e.target.value)} className="input" />
          <span className="text-mute">–</span>
          <input type="number" min="0" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={f.max} onChange={(e) => f.setMax(e.target.value)} className="input" />
        </div>
      </div>
      <div>
        <div className="label">Brand</div>
        <div className="max-h-52 space-y-2 overflow-y-auto pr-1" data-lenis-prevent>
          {f.allBrands.map((b) => (
            <label key={b} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={f.brands.includes(b)} onChange={() => f.toggleBrand(b)} className="h-4 w-4 accent-brand" /> {b}
            </label>
          ))}
        </div>
      </div>
      <button onClick={onReset} className="btn-outline h-10 w-full text-sm">Clear all filters</button>
    </div>
  );
}
