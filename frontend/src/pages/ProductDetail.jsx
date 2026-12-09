import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { categorySlug } from "../data/categories";
import { categoryImages } from "../assets/images";
import { describe, features } from "../utils/product";
import { money } from "../utils/format";
import { useCartContext } from "../context/CartContext";
import { api } from "../services/api";
import Icon from "../components/Icon";
import ProductGrid from "../components/ProductGrid";
import SectionHeading from "../components/SectionHeading";
import NotFound from "./NotFound";

export default function ProductDetail() {
  const { id } = useParams();
  const { products, loading } = useStore();
  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [fetchingSingle, setFetchingSingle] = useState(false);

  const productFromStore = products.find(
    (p) => String(p.id) === String(id) || String(p._id) === String(id)
  );

  useEffect(() => {
    if (window.location.hash !== "#reviews") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [id]);

  useEffect(() => {
    if (!productFromStore && !loading && id) {
      setFetchingSingle(true);
      api.products
        .getById(id)
        .then((res) => {
          if (res && res.product) {
            setFetchedProduct({ ...res.product, id: res.product._id || res.product.id });
          } else {
            setFetchedProduct(null);
          }
        })
        .catch(() => setFetchedProduct(null))
        .finally(() => setFetchingSingle(false));
    }
  }, [id, productFromStore, loading]);

  const product = productFromStore || fetchedProduct;

  if ((loading || fetchingSingle) && !product) {
    return (
      <div className="container-x py-16 text-center text-mute">
        Loading product details…
      </div>
    );
  }

  if (!product) return <NotFound />;

  return <Detail key={product.id || product._id} p={product} allProducts={products} />;
}

function Detail({ p, allProducts }) {
  const { add } = useCartContext();
  const { addProductReview } = useStore();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const fallbackImage = categoryImages[p.category] || categoryImages["Processors"];
  const galleryImages = [...new Set([
    ...(p.image ? [p.image] : []),
    ...(Array.isArray(p.images) ? p.images : []),
  ].filter((image) => typeof image === "string" && image.trim()))].slice(0, 6);
  if (!galleryImages.length) galleryImages.push(p.image || fallbackImage);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [thumbnailOffset, setThumbnailOffset] = useState(0);
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    if (window.location.hash === "#reviews") {
      const frame = window.requestAnimationFrame(() => {
        document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth" });
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, []);

  const productId = p._id || p.id;
  const out = p.stock === 0;
  const hasCategory = p.category && p.category !== "None";
  const catSlug = hasCategory ? categorySlug(p.category) : "";
  const discountPct =
    p.oldPrice && p.oldPrice > p.price
      ? Math.round((1 - p.price / p.oldPrice) * 100)
      : 0;
  const selectGalleryImage = (index) => {
    setSelectedImageIndex(index);
    setThumbnailOffset((current) => {
      if (index < current) return index;
      if (index >= current + 4) return index - 3;
      return current;
    });
  };
  const moveGalleryImage = (direction) => {
    const nextIndex = (selectedImageIndex + direction + galleryImages.length) % galleryImages.length;
    selectGalleryImage(nextIndex);
  };
  const maxThumbnailOffset = Math.max(0, galleryImages.length - 4);

  // Related products: prioritize same category, then fill up to 4 with other items
  const others = (allProducts || []).filter(
    (x) => String(x._id || x.id) !== String(productId)
  );
  const sameCategory = hasCategory
    ? others.filter((x) => x.category === p.category)
    : [];
  const fallbackOthers = others.filter((x) => !hasCategory || x.category !== p.category);
  const related = [...sameCategory, ...fallbackOthers].slice(0, 4);

  const reviewsList = Array.isArray(p.reviewsList) ? p.reviewsList : [];
  const hasReviewed =
    user && reviewsList.some((r) => String(r.user) === String(user._id || user.id));

  const formatWarranty = (days) => {
    const total = Number(days) || 0;
    if (total <= 0) return "No warranty";
    const years = Math.floor(total / 365);
    const months = Math.floor((total % 365) / 30);
    const remDays = (total % 365) % 30;
    const parts = [];
    if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
    if (months > 0) parts.push(`${months} ${months === 1 ? "month" : "months"}`);
    if (remDays > 0) parts.push(`${remDays} ${remDays === 1 ? "day" : "days"}`);
    return `${parts.join(" ")} official warranty`;
  };

  const rows = [
    ["Brand", p.brand],
    ["Category", hasCategory ? p.category : "General Hardware"],
    ["Specifications", p.spec || "Standard"],
    ["Warranty", formatWarranty(p.warrantyDays)],
    ["Condition", p.condition ? `${p.condition.charAt(0).toUpperCase()}${p.condition.slice(1)}` : "New"],
  ];

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal("login");
      return;
    }
    if (!comment.trim()) {
      setReviewMsg({ type: "error", text: "Please write a comment for your review." });
      return;
    }

    setSubmittingReview(true);
    setReviewMsg({ type: "", text: "" });

    try {
      await addProductReview(productId, { rating, comment: comment.trim() });
      setComment("");
      setReviewMsg({
        type: "success",
        text: hasReviewed ? "Your review has been updated!" : "Thank you! Your review has been posted.",
      });
    } catch (err) {
      setReviewMsg({
        type: "error",
        text: err.message || "Could not submit review. Please try again.",
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="container-x py-8">
      <nav className="text-sm text-mute" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink">Home</Link>
        {" / "}
        {catSlug ? (
          <Link to={`/category/${encodeURIComponent(catSlug)}`} className="hover:text-ink">{p.category}</Link>
        ) : (
          <Link to="/shop" className="hover:text-ink">Shop</Link>
        )}
        {" / "}
        <span className="text-ink">{p.name}</span>
      </nav>

      {/* Main Product Details */}
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <div className="relative grid aspect-square place-items-center overflow-hidden rounded-3xl border border-line bg-tile p-6">
            <img
              src={galleryImages[selectedImageIndex]}
              alt={`${p.name} - image ${selectedImageIndex + 1}`}
              className={`max-h-full w-4/5 object-contain ${out ? "opacity-50 grayscale" : ""}`}
            />
            {p.oldPrice && p.oldPrice > p.price && (
              <span className="absolute left-4 top-4 rounded-md bg-accent px-2.5 py-1 text-sm font-semibold text-white">
                Save {money(p.oldPrice - p.price)} ({discountPct}% OFF)
              </span>
            )}
            {!p.oldPrice && p.badge && (
              <span className="absolute left-4 top-4 rounded-md bg-brand px-2.5 py-1 text-sm font-semibold text-onbrand">
                {p.badge}
              </span>
            )}
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => moveGalleryImage(-1)}
                  aria-label="Show previous product image"
                  className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-ink shadow-soft hover:bg-card"
                >
                  <Icon name="left" className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveGalleryImage(1)}
                  aria-label="Show next product image"
                  className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-ink shadow-soft hover:bg-card"
                >
                  <Icon name="right" className="h-5 w-5" />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-card/90 px-2.5 py-1 text-xs font-semibold text-ink">
                  {selectedImageIndex + 1} / {galleryImages.length}
                </span>
              </>
            )}
          </div>
          {galleryImages.length > 1 && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setThumbnailOffset((offset) => Math.max(0, offset - 1))}
                disabled={thumbnailOffset === 0}
                aria-label="Show previous image previews"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="left" className="h-4 w-4" />
              </button>
              <div className="grid min-w-0 flex-1 grid-cols-4 gap-2">
                {galleryImages.slice(thumbnailOffset, thumbnailOffset + 4).map((image, visibleIndex) => {
                  const imageIndex = thumbnailOffset + visibleIndex;
                  return (
                    <button
                      key={`${image}-${imageIndex}`}
                      type="button"
                      onClick={() => selectGalleryImage(imageIndex)}
                      aria-label={`Show product image ${imageIndex + 1}`}
                      aria-pressed={selectedImageIndex === imageIndex}
                      className={`aspect-square overflow-hidden rounded-xl border bg-tile p-1 ${selectedImageIndex === imageIndex ? "border-brand ring-2 ring-brand/20" : "border-line"}`}
                    >
                      <img src={image} alt="" className="h-full w-full object-contain" />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setThumbnailOffset((offset) => Math.min(maxThumbnailOffset, offset + 1))}
                disabled={thumbnailOffset >= maxThumbnailOffset}
                aria-label="Show next image previews"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="right" className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-brand">{p.brand}</span>
            {hasCategory && (
              <span className="rounded-full bg-tile px-2.5 py-0.5 text-xs font-medium text-mute">
                {p.category}
              </span>
            )}
          </div>

          <h1 className="mt-1.5 text-3xl font-bold leading-tight tracking-tight">{p.name}</h1>

          <a href="#reviews" className="mt-3 inline-flex items-center gap-1.5 text-sm hover:opacity-80">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Icon
                  key={star}
                  name="star"
                  className={`h-4 w-4 ${star <= Math.round((p.reviews || reviewsList.length) > 0 ? (p.rating || 0) : 0) ? "text-amber-500" : "text-line"}`}
                  fill="currentColor"
                />
              ))}
            </div>
            <span className="font-semibold">{(p.reviews || reviewsList.length) > 0 ? (p.rating || 0) : 0}</span>
            <span className="text-mute">({p.reviews || reviewsList.length} reviews)</span>
          </a>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{money(p.price)}</span>
            {p.oldPrice && p.oldPrice > p.price && (
              <>
                <span className="text-lg text-mute line-through">{money(p.oldPrice)}</span>
                <span className="rounded bg-accent/10 px-2 py-0.5 text-xs font-bold text-accent">
                  -{discountPct}%
                </span>
              </>
            )}
          </div>

          {features(p).length > 0 && (
            <ul className="mt-4 space-y-2 text-sm">
              {features(p).map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <Icon name="check" className="h-4 w-4 shrink-0 text-brand" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-lg border border-line bg-card">
              <button
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="grid h-12 w-11 place-items-center"
                aria-label="Decrease quantity"
              >
                <Icon name="minus" className="h-4 w-4" />
              </button>
              <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
              <button
                onClick={() => setQty(Math.min(Math.max(1, p.stock), qty + 1))}
                className="grid h-12 w-11 place-items-center"
                aria-label="Increase quantity"
              >
                <Icon name="plus" className="h-4 w-4" />
              </button>
            </div>
            <button disabled={out} onClick={() => add(p, qty)} className="btn-primary h-12 flex-1 px-6 sm:flex-none">
              Add to cart
            </button>
            <button
              disabled={out}
              onClick={() => {
                add(p, qty);
                navigate("/checkout");
              }}
              className="btn-outline h-12 flex-1 px-6 sm:flex-none"
            >
              Buy now
            </button>
          </div>
          {out && <p className="mt-3 text-sm text-accent">This item is currently out of stock.</p>}

          <dl className="mt-8 divide-y divide-line rounded-2xl border border-line bg-card text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-mute">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <section
        aria-labelledby="product-description-heading"
        className="mt-12 rounded-2xl border border-line bg-card p-6 sm:p-8"
      >
        <h2 id="product-description-heading" className="text-2xl font-bold tracking-tight">
          Product Description
        </h2>
        <p className="mt-4 whitespace-pre-line leading-relaxed text-mute">
          {p.description?.trim() || describe(p)}
        </p>
      </section>

      {/* Customer Reviews Section */}
      <section id="reviews" className="mt-16 border-t border-line pt-12">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Customer Reviews</h2>
            <p className="mt-1 text-sm text-mute">
              Verified feedback and ratings from CSZ Store shoppers
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-2">
            <Icon name="star" className="h-5 w-5 text-amber-500" fill="currentColor" />
            <span className="text-lg font-bold">{(p.reviews || reviewsList.length) > 0 ? p.rating : "0"}</span>
            <span className="text-sm text-mute">
              / 5 ({p.reviews || reviewsList.length} { (p.reviews || reviewsList.length) === 1 ? "review" : "reviews"})
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Write a Review Form */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-line bg-card p-6 shadow-soft">
              <h3 className="text-lg font-bold">
                {hasReviewed ? "Update Your Review" : "Write a Review"}
              </h3>
              <p className="mt-1 text-xs text-mute">
                Share your experience with the {p.name}
              </p>

              {isAuthenticated ? (
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                  <div>
                    <label className="label">Your Rating</label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = star <= (hoverRating || rating);
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            aria-label={`Rate ${star} stars`}
                            className="p-1 transition hover:scale-110"
                          >
                            <Icon
                              name="star"
                              className={`h-6 w-6 ${active ? "text-amber-500" : "text-line"}`}
                              fill="currentColor"
                            />
                          </button>
                        );
                      })}
                      <span className="ml-2 text-xs font-semibold text-mute">
                        {rating} / 5
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="label">Your Review</label>
                    <textarea
                      required
                      rows={4}
                      maxLength={1000}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="What did you like or dislike? How is the performance?"
                      className="input h-auto py-2.5 resize-none"
                    />
                  </div>

                  {reviewMsg.text && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                        reviewMsg.type === "error"
                          ? "bg-red-500/10 text-red-500"
                          : "bg-green-500/10 text-green-600 dark:text-green-400"
                      }`}
                    >
                      {reviewMsg.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="btn-primary h-11 w-full text-sm"
                  >
                    {submittingReview
                      ? "Submitting…"
                      : hasReviewed
                      ? "Update Review"
                      : "Submit Review"}
                  </button>
                </form>
              ) : (
                <div className="mt-4 rounded-xl border border-line bg-tile/50 p-4 text-center">
                  <p className="text-sm text-mute">
                    Please sign in to your account to leave a review for this product.
                  </p>
                  <button
                    onClick={() => openAuthModal("login")}
                    className="btn-primary mt-3 h-10 px-5 text-sm"
                  >
                    Sign In to Review
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Reviews List */}
          <div className="lg:col-span-7">
            {reviewsList.length === 0 ? (
              <div className="grid place-items-center rounded-2xl border border-dashed border-line bg-card/50 p-10 text-center">
                <Icon name="star" className="h-8 w-8 text-mute/40" />
                <div className="mt-2 font-semibold">No written reviews yet</div>
                <p className="mt-1 text-sm text-mute">
                  Be the first customer to review this product!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviewsList.map((rev, idx) => (
                  <div
                    key={rev._id || idx}
                    className="rounded-2xl border border-line bg-card p-5 shadow-soft"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/10 text-sm font-bold text-brand">
                          {(rev.name || "U").charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-ink">{rev.name || "Customer"}</div>
                          <div className="text-xs text-mute">
                            {rev.createdAt
                              ? new Date(rev.createdAt).toLocaleDateString(undefined, {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })
                              : "Verified Buyer"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Icon
                            key={star}
                            name="star"
                            className={`h-3.5 w-3.5 ${star <= rev.rating ? "text-amber-500" : "text-line"}`}
                            fill="currentColor"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-ink/90">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related / Recommended Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-line pt-12">
          <SectionHeading
            title="Related products"
            to={catSlug ? `/category/${catSlug}` : "/shop"}
            linkText={hasCategory ? `More in ${p.category}` : "Browse all"}
          />
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
