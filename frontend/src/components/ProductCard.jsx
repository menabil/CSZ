import { Link } from "react-router-dom";
import Icon from "./Icon";
import { categoryImages } from "../assets/images";
import { money } from "../utils/format";
import { useCartContext } from "../context/CartContext";
import { useStore } from "../context/StoreContext";

const fallbackImageScale = {
  Processors: "scale-[1.8]",
  "Graphics Cards": "scale-[1.05]",
  Memory: "scale-100",
  Storage: "scale-100",
  Motherboards: "scale-[1.4]",
  "Power Supplies": "scale-[1.2]",
  Cooling: "scale-[1.5]",
  Cases: "scale-[1.3]",
};

export default function ProductCard({
  product: p,
  onSelectBuildPart,
  isSelectedForBuild = false,
}) {
  const { add } = useCartContext();
  const { favoriteIds, toggleFavorite } = useStore();
  const out = p.stock === 0;
  const low = !out && p.stock < 10;
  const image = p.image || categoryImages[p.category] || categoryImages["Processors"];
  const imageScale = p.image ? "" : fallbackImageScale[p.category] || "";
  const liked = favoriteIds.includes(String(p._id || p.id));

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card transition hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-square overflow-hidden bg-tile">
        <Link to={`/product/${p.id}`} aria-label={`View ${p.name}`}>
          <img src={image} alt={p.name} loading="lazy" className={`h-full w-full object-contain p-5 transition duration-300 ${imageScale || "group-hover:scale-105"} ${out ? "opacity-50 grayscale" : ""}`} />
        </Link>
        {(p.badge || p.oldPrice) && (
          <span className="absolute left-3 top-3 rounded-md bg-accent px-2 py-1 text-xs font-semibold text-white">
            {p.oldPrice ? `Save ${money(p.oldPrice - p.price)}` : p.badge}
          </span>
        )}
        <button onClick={() => toggleFavorite(p)} aria-pressed={liked} aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-card shadow-soft transition ${liked ? "text-red-500" : "text-mute hover:text-ink"}`}>
          <Icon name="heart" className="h-[18px] w-[18px]" fill={liked ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="text-xs text-mute">{p.brand}</div>
        <h3 className="mt-1 font-semibold leading-snug"><Link to={`/product/${p.id}`} className="hover:text-brand">{p.name}</Link></h3>
        <div className="mt-2 flex items-center gap-1 text-sm">
          <Icon name="star" className={`h-4 w-4 ${(p.reviews || 0) > 0 ? "text-amber-500" : "text-line"}`} fill="currentColor" />
          <span className="font-semibold">{(p.reviews || 0) > 0 ? (p.rating || 0) : 0}</span>
          <span className="text-mute">({p.reviews || 0})</span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold">{money(p.price)}</span>
              {p.oldPrice && <span className="text-sm text-mute line-through">{money(p.oldPrice)}</span>}
            </div>
            <div className={`mt-0.5 text-xs ${out ? "text-accent" : "text-mute"}`}>{out ? "Out of stock" : "In stock"}</div>
          </div>
          {onSelectBuildPart ? (
            <button
              onClick={() => onSelectBuildPart(p)}
              disabled={out}
              className="btn-primary h-10 px-4 text-sm"
            >
              {isSelectedForBuild ? "Selected" : "Select"}
            </button>
          ) : (
            <button onClick={() => add(p)} disabled={out} className="btn-primary h-10 px-4 text-sm">Add</button>
          )}
        </div>
      </div>
    </article>
  );
}
