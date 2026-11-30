import { useMemo, useState } from "react";

// Availability filter values
export const AVAILABILITY = ["new", "instock", "used", "outofstock"];

// Filters a product list by search text, brand, price range, availability and sort order.
export default function useProductFilter(products, query = "") {
  const [sort, setSort] = useState("featured");
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [inStock, setInStock] = useState(false);
  const [availability, setAvailability] = useState([]); // "new" | "instock" | "used" | "outofstock"

  const allBrands = useMemo(() => [...new Set(products.map((p) => p.brand))].sort(), [products]);
  const allCategories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter((category) => category && category !== "None"))].sort(),
    [products]
  );

  const list = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const lo = min === "" ? 0 : Number(min);
    const hi = max === "" ? Infinity : Number(max);
    let result = products.filter((p) => {
      const hay = `${p.name} ${p.brand} ${p.spec} ${p.category} ${p.description || ""}`.toLowerCase();
      const isNew = (p.condition || "new").toLowerCase() === "new";
      const isUsed = (p.condition || "").toLowerCase() === "used";
      const hasStock = p.stock > 0;

      // availability multi-filter
      if (availability.length > 0) {
        const matchNew = availability.includes("new") && isNew;
        const matchInStock = availability.includes("instock") && hasStock;
        const matchUsed = availability.includes("used") && isUsed;
        const matchOutOfStock = availability.includes("outofstock") && !hasStock;
        if (!matchNew && !matchInStock && !matchUsed && !matchOutOfStock) return false;
      }

      return (
        words.every((w) => hay.includes(w)) &&
        (categories.length === 0 || categories.includes(p.category)) &&
        (brands.length === 0 || brands.includes(p.brand)) &&
        p.price >= lo &&
        p.price <= hi &&
        (!inStock || hasStock)
      );
    });
    if (sort === "low") result = [...result].sort((a, b) => a.price - b.price);
    if (sort === "high") result = [...result].sort((a, b) => b.price - a.price);
    if (sort === "rating") result = [...result].sort((a, b) => b.rating - a.rating);
    return result;
  }, [products, query, categories, brands, min, max, inStock, availability, sort]);

  const toggleCategory = (category) =>
    setCategories((current) =>
      current.includes(category)
        ? current.filter((value) => value !== category)
        : [...current, category]
    );
  const toggleBrand = (b) => setBrands((c) => (c.includes(b) ? c.filter((x) => x !== b) : [...c, b]));
  const toggleAvailability = (val) =>
    setAvailability((c) => (c.includes(val) ? c.filter((x) => x !== val) : [...c, val]));
  const reset = () => {
    setCategories([]); setBrands([]); setMin(""); setMax("");
    setInStock(false); setAvailability([]); setSort("featured");
  };
  const activeCount =
    categories.length + brands.length +
    (min !== "" || max !== "" ? 1 : 0) +
    (inStock ? 1 : 0) +
    availability.length;

  return {
    list, allCategories, categories, toggleCategory,
    allBrands, sort, setSort, brands, toggleBrand,
    min, setMin, max, setMax,
    inStock, setInStock,
    availability, toggleAvailability,
    reset, activeCount,
  };
}
