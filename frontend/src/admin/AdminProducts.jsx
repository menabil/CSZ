import { useState } from "react";
import Icon from "../components/Icon";
import { useStore } from "../context/StoreContext";
import { CATEGORIES } from "../data/categories";
import { categoryImages } from "../assets/images";
import { money } from "../utils/format";
import { api } from "../services/api";

const optimizeProductImage = async (file) => {
  if (file.type === "image/svg+xml" || typeof createImageBitmap !== "function") return file;

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error("Could not optimize the selected image")),
        "image/webp",
        0.76
      );
    });

    return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), { type: "image/webp" });
  } finally {
    bitmap.close();
  }
};

const isCloudinaryImage = (image) =>
  typeof image === "string" && /^https?:\/\/res\.cloudinary\.com\//i.test(image);

export default function AdminProducts() {
  const { products, updateProductStock, updateProduct, addProduct, deleteProduct } = useStore();
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("All");
  const [selectedBrand, setSelectedBrand] = useState("All");
  const [stockFilter, setStockFilter] = useState("All"); // All, Low, Out
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [saveError, setSaveError] = useState("");

  const [form, setForm] = useState({
    name: "",
    category: "None",
    brand: "",
    spec: "",
    description: "",
    price: "",
    oldPrice: "",
    percentOff: "",
    stock: "10",
    condition: "new",
    warrantyDays: "",
    badge: "",
    image: "",
    images: [],
  });

  const filtered = products.filter((p) => {
    const term = search.toLowerCase();
    const matchSearch =
      !search ||
      p.name?.toLowerCase().includes(term) ||
      p.brand?.toLowerCase().includes(term) ||
      p.spec?.toLowerCase().includes(term) ||
      p.description?.toLowerCase().includes(term);
    const matchCat = selectedCat === "All" || p.category === selectedCat;
    const matchBrand = selectedBrand === "All" || p.brand === selectedBrand;
    const matchStock =
      stockFilter === "All" ||
      (stockFilter === "Low" && p.stock > 0 && p.stock <= 5) ||
      (stockFilter === "Out" && p.stock === 0) ||
      (stockFilter === "In" && p.stock > 5);
    const price = Number(p.price);
    const matchPrice =
      (minPrice === "" || price >= Number(minPrice)) &&
      (maxPrice === "" || price <= Number(maxPrice));
    return matchSearch && matchCat && matchBrand && matchStock && matchPrice;
  });
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))].sort();
  const customCategories = [...new Set(products.map((product) => product.category).filter((category) => category && category !== "None"))]
    .filter((category) => !CATEGORIES.some((item) => item.name.toLowerCase() === category.toLowerCase()))
    .sort();
  const categoryOptions = [...CATEGORIES.map((category) => category.name), ...customCategories];

  const handleOpenAdd = () => {
    setForm({
      name: "",
      category: "None",
      brand: "",
      spec: "",
      description: "",
      price: "",
      oldPrice: "",
      percentOff: "",
      stock: "15",
      condition: "new",
      warrantyDays: "",
      badge: "",
      image: "",
      images: [],
    });
    setUploadError("");
    setSaveError("");
    setIsAdding(true);
  };

  const handleOpenEdit = (p) => {
    setEditingProduct(p);
    setForm({
      name: p.name,
      category: p.category,
      brand: p.brand,
      spec: p.spec,
      description: p.description || "",
      price: String(p.price),
      oldPrice: p.oldPrice ? String(p.oldPrice) : "",
      percentOff: p.oldPrice && p.price ? String(Math.round((1 - p.price / p.oldPrice) * 100)) : "",
      stock: String(p.stock),
      condition: p.condition || "new",
      warrantyDays: p.warrantyDays ? String(p.warrantyDays) : "",
      badge: p.badge || "",
      image: p.image || p.images?.[0] || "",
      images: [...new Set([p.image, ...(Array.isArray(p.images) ? p.images : [])].filter(Boolean))].slice(0, 6),
    });
    setUploadError("");
    setSaveError("");
  };

  const handleImageFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    if (files.some((file) => !file.type.startsWith("image/"))) {
      setUploadError("Please select a valid image file (PNG, JPG, WEBP, SVG)");
      return;
    }

    if (form.images.length + files.length > 6) {
      setUploadError(`You can upload up to 6 images. ${form.images.length} already selected.`);
      return;
    }

    setUploading(true);
    setUploadError("");

    try {
      const preparedFiles = await Promise.all(files.map(optimizeProductImage));
      const results = await Promise.allSettled(preparedFiles.map((file) => api.upload.uploadImage(file)));
      const uploadedUrls = results.map((result) =>
        result.status === "fulfilled" ? result.value?.url : null
      ).filter(Boolean);
      const failedCount = files.length - uploadedUrls.length;

      if (uploadedUrls.length) {
        setForm((prev) => {
          const images = [...prev.images, ...uploadedUrls].slice(0, 6);
          return { ...prev, images, image: images[0] || "" };
        });
      }
      if (failedCount) {
        setUploadError(`${uploadedUrls.length} image(s) uploaded; ${failedCount} failed. Please retry the failed upload(s).`);
      }
    } catch (err) {
      setUploadError(err.message || "Failed to upload images to Cloudinary");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price || !form.category.trim()) return;
    setSaveError("");

    // Calculate prices based on percent off
    const enteredPrice = Number(form.price);
    const pct = form.percentOff ? Number(form.percentOff) : 0;
    let finalPrice = enteredPrice;
    let finalOldPrice = form.oldPrice ? Number(form.oldPrice) : null;

    if (pct > 0 && pct < 100) {
      // Entered price becomes oldPrice, discounted becomes the new price
      finalOldPrice = enteredPrice;
      finalPrice = Math.round(enteredPrice * (1 - pct / 100));
    } else {
      finalOldPrice = null;
    }

    const productData = {
      name: form.name,
      category:
        CATEGORIES.find((category) => category.name.toLowerCase() === form.category.trim().toLowerCase())?.name ||
        form.category.trim(),
      brand: form.brand || "Generic",
      spec: form.spec || "Hardware component",
      description: form.description,
      price: finalPrice,
      oldPrice: finalOldPrice,
      stock: Number(form.stock),
      condition: form.condition || "new",
      warrantyDays: form.warrantyDays ? Math.max(0, Math.floor(Number(form.warrantyDays))) : 0,
      badge: form.badge.trim() || (form.condition ? `${form.condition.charAt(0).toUpperCase()}${form.condition.slice(1)}` : "New"),
      image: form.images[0] || "",
      images: form.images.slice(1, 6),
    };

    try {
      if (editingProduct) {
        await updateProduct(editingProduct._id || editingProduct.id, productData);
        setEditingProduct(null);
      } else {
        await addProduct(productData);
        setIsAdding(false);
      }
    } catch (err) {
      setSaveError(err.message || "Could not save product. Please try again.");
    }
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Products & Inventory</h1>
          <p className="mt-1 text-sm text-mute">
            Add hardware products, upload product images to Cloudinary, and manage stock levels.
          </p>
        </div>
        <button onClick={handleOpenAdd} className="btn-primary inline-flex h-10 w-full items-center justify-center gap-2 px-4 text-sm sm:w-auto">
          <Icon name="plus" className="h-4 w-4" /> Add Product
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="input h-10 w-full min-w-0 text-xs sm:w-auto"
            >
              <option value="All">All Categories</option>
              {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>

            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="input h-10 w-full min-w-0 text-xs sm:w-auto"
            >
              <option value="All">All Brands</option>
              {brands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}
            </select>

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="input col-span-2 h-10 w-full min-w-0 text-xs sm:col-span-1 sm:w-auto"
            >
              <option value="All">All Stock Levels</option>
              <option value="In">In Stock (&gt; 5)</option>
              <option value="Low">Low Stock (1 – 5)</option>
              <option value="Out">Out of Stock (0)</option>
            </select>
          </div>

          <div className="relative w-full min-w-0 lg:w-72 lg:shrink-0">
            <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, brands, specs…"
              className="input h-10 w-full pl-9 text-xs"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <span className="col-span-2 text-xs font-medium text-mute sm:col-span-1">Price range:</span>
          <input
            type="number"
            min="0"
            aria-label="Minimum product price"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min"
            className="input h-9 w-full min-w-0 text-xs sm:w-24"
          />
          <input
            type="number"
            min="0"
            aria-label="Maximum product price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max"
            className="input h-9 w-full min-w-0 text-xs sm:w-24"
          />
        </div>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-soft">
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <Icon name="box" className="mx-auto h-10 w-10 text-mute/50" />
            <p className="mt-3 font-semibold">No products found</p>
            <p className="mt-1 text-xs text-mute">Try changing your search or filters.</p>
          </div>
        ) : (
          <>
            <div className="grid gap-3 p-3 sm:grid-cols-2 lg:hidden">
              {filtered.map((prod) => {
                const isOut = prod.stock === 0;
                const isLow = !isOut && prod.stock <= 5;
                const uploadedToCloudinary = isCloudinaryImage(prod.image);
                const prodId = prod._id || prod.id;

                return (
                  <article key={prodId} className="min-w-0 rounded-xl border border-line p-3">
                    <div className="flex min-w-0 gap-3">
                      <img
                        src={prod.image || categoryImages[prod.category] || categoryImages["Processors"]}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-lg border border-line/40 bg-tile object-contain p-1"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="break-words text-sm font-semibold leading-tight text-ink">{prod.name}</span>
                          <span
                            title={uploadedToCloudinary ? "Uploaded to Cloudinary" : "Not uploaded to Cloudinary"}
                            aria-label={uploadedToCloudinary ? "Uploaded to Cloudinary" : "Not uploaded to Cloudinary"}
                            className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                              uploadedToCloudinary
                                ? "bg-green-500/10 text-green-600 dark:text-green-400"
                                : "bg-red-500/10 text-red-600 dark:text-red-400"
                            }`}
                          >
                            <Icon name={uploadedToCloudinary ? "check" : "x"} className="h-3 w-3" />
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-xs text-mute">{prod.brand} · {prod.category}</div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-start justify-between gap-2 border-t border-line pt-3">
                      <div className="min-w-0">
                        <div className="font-semibold">{money(prod.price)}</div>
                        {prod.oldPrice && (
                          <div className="text-xs text-mute line-through">{money(prod.oldPrice)}</div>
                        )}
                        <span
                          className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isOut
                              ? "bg-red-500/10 text-red-600 dark:text-red-400"
                              : isLow
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              : "bg-green-500/10 text-green-600 dark:text-green-400"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${isOut ? "bg-red-500" : isLow ? "bg-amber-500" : "bg-green-500"}`} />
                          {isOut ? "Out of stock" : isLow ? `Low (${prod.stock})` : "In stock"}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => updateProductStock(prodId, prod.stock - 1)}
                          disabled={prod.stock <= 0}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-line hover:bg-tile disabled:opacity-30"
                          title="Decrease stock"
                        >
                          <Icon name="minus" className="h-3 w-3" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={prod.stock}
                          onChange={(e) => updateProductStock(prodId, e.target.value)}
                          aria-label={`Stock for ${prod.name}`}
                          className="input h-8 w-12 px-1 text-center text-xs font-semibold"
                        />
                        <button
                          onClick={() => updateProductStock(prodId, prod.stock + 1)}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-line hover:bg-tile"
                          title="Increase stock"
                        >
                          <Icon name="plus" className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        onClick={() => handleOpenEdit(prod)}
                        className="btn-outline grid h-8 w-8 place-items-center text-mute hover:text-brand"
                        title="Edit product"
                        aria-label={`Edit ${prod.name}`}
                      >
                        <Icon name="edit" className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete ${prod.name}?`)) {
                            deleteProduct(prodId);
                          }
                        }}
                        className="btn-outline grid h-8 w-8 place-items-center text-mute hover:text-red-500"
                        title="Delete product"
                        aria-label={`Delete ${prod.name}`}
                      >
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-tile/40 text-xs font-semibold uppercase text-mute">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Stock Level</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((prod) => {
                const isOut = prod.stock === 0;
                const isLow = !isOut && prod.stock <= 5;
                const uploadedToCloudinary = isCloudinaryImage(prod.image);
                const prodId = prod._id || prod.id;

                return (
                  <tr key={prodId} className="transition hover:bg-tile/30">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.image || categoryImages[prod.category] || categoryImages["Processors"]}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-lg bg-tile object-contain p-1 border border-line/40"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-ink leading-tight flex items-center gap-1.5">
                            <span>{prod.name}</span>
                            <span
                              title={uploadedToCloudinary ? "Uploaded to Cloudinary" : "Not uploaded to Cloudinary"}
                              aria-label={uploadedToCloudinary ? "Uploaded to Cloudinary" : "Not uploaded to Cloudinary"}
                              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                                uploadedToCloudinary
                                  ? "bg-green-500/10 text-green-600 dark:text-green-400"
                                  : "bg-red-500/10 text-red-600 dark:text-red-400"
                              }`}
                            >
                              <Icon name={uploadedToCloudinary ? "check" : "x"} className="h-3 w-3" />
                            </span>
                          </div>
                          <div className="text-xs text-mute">
                            {prod.brand}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-mute whitespace-nowrap">
                      {prod.category}
                    </td>
                    <td className="px-5 py-3.5 font-semibold whitespace-nowrap">
                      <div>{money(prod.price)}</div>
                      {prod.oldPrice && (
                        <div className="text-xs text-mute line-through">{money(prod.oldPrice)}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateProductStock(prodId, prod.stock - 1)}
                          disabled={prod.stock <= 0}
                          className="grid h-7 w-7 place-items-center rounded border border-line hover:bg-tile disabled:opacity-30"
                          title="Decrease stock"
                        >
                          <Icon name="minus" className="h-3 w-3" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={prod.stock}
                          onChange={(e) => updateProductStock(prodId, e.target.value)}
                          className="input h-7 w-14 px-1 text-center text-xs font-semibold"
                        />
                        <button
                          onClick={() => updateProductStock(prodId, prod.stock + 1)}
                          className="grid h-7 w-7 place-items-center rounded border border-line hover:bg-tile"
                          title="Increase stock"
                        >
                          <Icon name="plus" className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isOut
                            ? "bg-red-500/10 text-red-600 dark:text-red-400"
                            : isLow
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : "bg-green-500/10 text-green-600 dark:text-green-400"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isOut ? "bg-red-500" : isLow ? "bg-amber-500" : "bg-green-500"
                          }`}
                        />
                        {isOut ? "Out of stock" : isLow ? `Low (${prod.stock})` : "In stock"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(prod)}
                          className="btn-outline h-8 w-8 px-0 text-mute hover:text-brand"
                          title="Edit product"
                        >
                          <Icon name="edit" className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete ${prod.name}?`)) {
                              deleteProduct(prodId);
                            }
                          }}
                          className="btn-outline h-8 w-8 px-0 text-mute hover:text-red-500"
                          title="Delete product"
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {(isAdding || editingProduct) && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-2 sm:p-4">
          <div className="relative my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-card p-4 shadow-lift sm:rounded-3xl sm:p-6 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => {
                setIsAdding(false);
                setEditingProduct(null);
              }}
              className="absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-lg hover:bg-tile text-mute hover:text-ink"
            >
              <Icon name="x" className="h-5 w-5" />
            </button>

            <h2 className="pr-10 text-xl font-bold">
              {editingProduct ? "Edit Product" : "Add New Product"}
            </h2>
            <p className="text-xs text-mute mt-0.5">
              Product updates and Cloudinary uploads are saved directly to MongoDB.
            </p>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {/* Product Images & Cloudinary Uploader */}
              <div className="rounded-2xl border border-line bg-tile/40 p-4">
                <label className="label mb-2">Product Images (up to 6)</label>
                <div className="space-y-3">
                  {form.images.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {form.images.map((image, index) => (
                        <div key={`${image}-${index}`} className="relative aspect-square overflow-hidden rounded-xl border border-line bg-card">
                          <img src={image} alt={`Product preview ${index + 1}`} className="h-full w-full object-contain p-1" />
                          <button
                            type="button"
                            onClick={() => setForm((prev) => {
                              const images = prev.images.filter((_, imageIndex) => imageIndex !== index);
                              return { ...prev, images, image: images[0] || "" };
                            })}
                            aria-label={`Remove image ${index + 1}`}
                            className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-card text-mute shadow hover:text-accent"
                          >
                            <Icon name="x" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="min-w-0">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageFileChange}
                      disabled={uploading || form.images.length >= 6}
                      className="block w-full text-xs text-mute file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brand file:text-onbrand hover:file:brightness-110 cursor-pointer"
                    />
                    <div className="mt-1 text-[11px] text-mute">
                      {uploading ? (
                        <span className="text-brand font-medium animate-pulse">
                          Uploading images to Cloudinary...
                        </span>
                      ) : (
                        `${form.images.length}/6 images selected. The first image is used as the main product image.`
                      )}
                    </div>
                    {uploadError && (
                      <div className="text-[11px] text-red-500 mt-1">{uploadError}</div>
                    )}
                  </div>
                </div>
              </div>
              {saveError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
                  {saveError}
                </div>
              )}

              <div>
                <label className="label">Product Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Core i9-14900K"
                  className="input"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="product-category">Category</label>
                  {(() => {
                    const isOtherCategory =
                      form.category !== "None" && !categoryOptions.includes(form.category);
                    if (isOtherCategory) {
                      return (
                        <div className="relative flex items-center">
                          <input
                            id="product-category"
                            type="text"
                            required
                            autoFocus
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                            placeholder="Enter custom category"
                            className="input pr-14"
                          />
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, category: "None" })}
                            className="absolute right-2 rounded px-1.5 py-0.5 text-[11px] font-medium text-mute hover:bg-tile hover:text-ink"
                            title="Back to category list"
                          >
                            List
                          </button>
                        </div>
                      );
                    }
                    return (
                      <select
                        id="product-category"
                        required
                        value={form.category}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            category: e.target.value === "__others__" ? "" : e.target.value,
                          })
                        }
                        className="input"
                      >
                        <option value="None">None</option>
                        {categoryOptions.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                        <option value="__others__">Others</option>
                      </select>
                    );
                  })()}
                </div>
                <div>
                  <label className="label">Brand</label>
                  <input
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="e.g. Intel / ASUS"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="label">Specifications / Subtitle</label>
                <input
                  required
                  value={form.spec}
                  onChange={(e) => setForm({ ...form, spec: e.target.value })}
                  placeholder="e.g. 24 cores · 32 threads · LGA1700"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Full Description</label>
                <textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Enter the complete product description"
                  className="input h-auto resize-y py-2.5"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">Price (৳)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="299"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Discount (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={form.percentOff}
                    onChange={(e) => setForm({ ...form, percentOff: e.target.value })}
                    placeholder="0"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Initial Stock</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    placeholder="10"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Warranty (Days)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.warrantyDays}
                    onChange={(e) => setForm({ ...form, warrantyDays: e.target.value.replace(/\D/g, "") })}
                    placeholder="e.g. 365"
                    className="input"
                  />
                </div>
              </div>

              {/* Price Preview */}
              {form.price && Number(form.percentOff) > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-tile/40 p-3">
                  <div className="text-xs text-mute">Price Preview:</div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold text-green-500">
                      ৳{Math.round(Number(form.price) * (1 - Number(form.percentOff) / 100))}
                    </span>
                    <span className="text-sm text-mute line-through">৳{form.price}</span>
                    <span className="rounded bg-accent/10 px-1.5 py-0.5 text-xs font-bold text-accent">
                      {form.percentOff}% OFF
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="label">Badge (optional)</label>
                <input
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  placeholder="e.g. Best seller / Hot deal / New"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Condition</label>
                <select
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  className="input"
                >
                  <option value="new">New</option>
                  <option value="used">Used</option>
                </select>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setEditingProduct(null);
                  }}
                  className="btn-outline h-10 w-full px-4 text-sm sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="btn-primary h-10 w-full px-5 text-sm sm:w-auto"
                >
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
