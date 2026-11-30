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
  const [availability, setAvailability] = useState([]); // "new" | "instock" | "used" | "outofstock"

  const allBrands = useMemo(
    () => [...new Set(products.map((p) => p.brand).filter(Boolean))].sort(),
    [products]
  );
  const allCategories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter((category) => category && category !== "None"))].sort(),
    [products]
  );

  const list = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const parsedMin = Number(min);
    const parsedMax = Number(max);
    const lo = min === "" || Number.isNaN(parsedMin) ? 0 : parsedMin;
    const hi = max === "" || Number.isNaN(parsedMax) ? Infinity : parsedMax;

    const wantNew = availability.includes("new");
    const wantUsed = availability.includes("used");
    const wantInStock = availability.includes("instock");
    const wantOutOfStock = availability.includes("outofstock");
    const filterCondition = wantNew || wantUsed;
    const filterStock = wantInStock || wantOutOfStock;

    let result = products.filter((p) => {
      const hay = `${p.name} ${p.brand} ${p.spec} ${p.category} ${p.description || ""}`.toLowerCase();
      const condition = (p.condition || "new").toLowerCase();
      const hasStock = p.stock > 0;

      if (filterCondition) {
        const matchesCondition = (wantNew && condition === "new") || (wantUsed && condition === "used");
        if (!matchesCondition) return false;
      }

      if (filterStock) {
        const matchesStock = (wantInStock && hasStock) || (wantOutOfStock && !hasStock);
        if (!matchesStock) return false;
      }

      return (
        words.every((w) => hay.includes(w)) &&
        (categories.length === 0 || categories.includes(p.category)) &&
        (brands.length === 0 || brands.includes(p.brand)) &&
        p.price >= lo &&
        p.price <= hi
      );
    });
    if (sort === "low") result = [...result].sort((a, b) => a.price - b.price);
    if (sort === "high") result = [...result].sort((a, b) => b.price - a.price);
    if (sort === "rating") result = [...result].sort((a, b) => b.rating - a.rating);
    return result;
  }, [products, query, categories, brands, min, max, availability, sort]);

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
    setCategories([]);
    setBrands([]);
    setMin("");
    setMax("");
    setAvailability([]);
    setSort("featured");
  };
  const activeCount =
    categories.length +
    brands.length +
    (min !== "" || max !== "" ? 1 : 0) +
    availability.length;

  return {
    list, allCategories, categories, toggleCategory,
    allBrands, sort, setSort, brands, toggleBrand,
    min, setMin, max, setMax,
    availability, toggleAvailability,
    reset, activeCount,
  };
}
