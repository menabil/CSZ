import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useStore } from "../context/StoreContext";
import { api } from "../services/api";
import { money } from "../utils/format";
import Icon from "../components/Icon";
import ProductGrid from "../components/ProductGrid";

const profileFields = (user) => ({
  name: user?.name || "",
  phone: user?.phone || "",
  address: user?.address || "",
  city: user?.city || "",
  postcode: user?.postcode || "",
});

const orderDate = (date) => {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? "Date unavailable"
    : parsed.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const statusClass = (status) => {
  if (status === "Delivered") return "bg-green-500/10 text-green-600 dark:text-green-400";
  if (status === "Cancelled") return "bg-red-500/10 text-red-500";
  return "bg-amber-500/10 text-amber-600 dark:text-amber-400";
};

export default function AccountDashboard() {
  const { user, updateProfile } = useAuth();
  const { products, favoriteProducts } = useStore();
  const [profile, setProfile] = useState(() => profileFields(user));
  const [profileMessage, setProfileMessage] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [ordersRequest, setOrdersRequest] = useState(0);

  useEffect(() => {
    setProfile(profileFields(user));
  }, [user]);

  useEffect(() => {
    let active = true;
    setOrdersLoading(true);
    setOrdersError("");

    api.orders
      .getMyOrders()
      .then((res) => {
        if (!Array.isArray(res.orders)) throw new Error("Could not load your orders.");
        if (active) setOrders(res.orders);
      })
      .catch((err) => {
        if (active) {
          setOrders([]);
          setOrdersError(err.message || "Could not load your orders. Please try again.");
        }
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ordersRequest]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage(null);

    const result = await updateProfile(profile);
    setProfileMessage(
      result.success
        ? { type: "success", text: "Your personal details have been updated." }
        : { type: "error", text: result.message || "Could not update your details." }
    );
    setSavingProfile(false);
  };

  const totalSpent = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + (Number(order.total) || 0), 0);

  return (
    <div className="container-x py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand">My Account</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Welcome, {user?.name}</h1>
          <p className="mt-1 text-sm text-mute">Manage your profile, orders, reviews, and favorite products.</p>
        </div>
        <Link to="/shop" className="btn-outline h-10 self-start px-4 text-sm sm:self-auto">
          Continue shopping
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Orders", value: orders.length, icon: "box" },
          { label: "Favorite products", value: favoriteProducts.length, icon: "heart" },
          { label: "Total spent", value: money(totalSpent), icon: "dollar" },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand">
              <Icon name={stat.icon} className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs text-mute">{stat.label}</div>
              <div className="text-lg font-bold">{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
          <h2 className="text-xl font-bold">Personal details</h2>
          <p className="mt-1 text-sm text-mute">Update your contact and delivery information.</p>

          <form onSubmit={saveProfile} className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="account-name">Full name</label>
              <input
                id="account-name"
                required
                maxLength={60}
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="account-email">Email</label>
              <input id="account-email" readOnly value={user?.email || ""} className="input bg-tile text-mute" />
            </div>
            <div>
              <label className="label" htmlFor="account-phone">Phone</label>
              <input
                id="account-phone"
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="account-address">Delivery address</label>
              <input
                id="account-address"
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                className="input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="account-city">City</label>
                <input
                  id="account-city"
                  value={profile.city}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label" htmlFor="account-postcode">Postcode</label>
                <input
                  id="account-postcode"
                  value={profile.postcode}
                  onChange={(e) => setProfile({ ...profile, postcode: e.target.value })}
                  className="input"
                />
              </div>
            </div>

            {profileMessage && (
              <p className={`rounded-xl px-3 py-2 text-sm ${profileMessage.type === "error" ? "bg-red-500/10 text-red-500" : "bg-green-500/10 text-green-600 dark:text-green-400"}`}>
                {profileMessage.text}
              </p>
            )}

            <button type="submit" disabled={savingProfile} className="btn-primary h-11 w-full text-sm">
              {savingProfile ? "Saving…" : "Save personal details"}
            </button>
          </form>
        </section>

        <section>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Order history</h2>
              <p className="mt-1 text-sm text-mute">Track orders and review products you bought.</p>
            </div>
            {!ordersLoading && (
              <button
                onClick={() => setOrdersRequest((current) => current + 1)}
                className="text-xs font-semibold text-brand hover:underline"
              >
                Refresh
              </button>
            )}
          </div>

          {ordersLoading ? (
            <div className="mt-4 rounded-2xl border border-line bg-card p-8 text-center text-sm text-mute">
              Loading your orders…
            </div>
          ) : ordersError ? (
            <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-500">
              <p>{ordersError}</p>
              <button onClick={() => setOrdersRequest((current) => current + 1)} className="mt-3 font-semibold underline">
                Try again
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-line bg-card p-8 text-center">
              <Icon name="box" className="mx-auto h-8 w-8 text-mute" />
              <p className="mt-2 font-semibold">No orders yet</p>
              <p className="mt-1 text-sm text-mute">Your orders will appear here after checkout.</p>
              <Link to="/shop" className="btn-primary mt-4 inline-flex h-10 items-center px-4 text-sm">
                Browse products
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {orders.map((order) => (
                <article key={order._id || order.orderId} className="overflow-hidden rounded-2xl border border-line bg-card">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
                    <div>
                      <div className="font-bold">{order.orderId || "Order"}</div>
                      <div className="mt-1 text-xs text-mute">{orderDate(order.createdAt)}</div>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(order.status)}`}>
                      {order.status || "Pending"}
                    </span>
                  </div>
                  <ul className="divide-y divide-line px-4">
                    {(order.items || []).map((item, index) => {
                      const productRef = typeof item.product === "object"
                        ? item.product?._id || item.product?.id
                        : item.product;
                      const matchedProduct = products.find(
                        (product) => String(product._id || product.id) === String(productRef)
                      ) || products.find((product) => product.name === item.name);
                      const reviewProductId = matchedProduct
                        ? matchedProduct._id || matchedProduct.id
                        : productRef;
                      const quantity = Number(item.qty) || 1;

                      return (
                        <li key={`${order.orderId}-${item.name}-${index}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <div className="font-medium">{item.name}</div>
                            <div className="mt-0.5 text-xs text-mute">
                              Qty {quantity} · {money(Number(item.price) || 0)} each
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold">{money((Number(item.price) || 0) * quantity)}</span>
                            {reviewProductId && (
                              <Link
                                to={`/product/${encodeURIComponent(reviewProductId)}#reviews`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                              >
                                <Icon name="star" className="h-3.5 w-3.5" />
                                Review
                              </Link>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="flex flex-wrap justify-between gap-2 border-t border-line bg-tile/40 px-4 py-3 text-xs">
                    <span className="text-mute">
                      {order.payment ? `Payment: ${order.payment.toUpperCase()}` : "Payment details unavailable"}
                    </span>
                    <span className="font-bold">Total: {money(Number(order.total) || 0)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Favorite products</h2>
            <p className="mt-1 text-sm text-mute">Products you saved from the shop.</p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-brand hover:underline">Browse shop</Link>
        </div>

        {favoriteProducts.length > 0 ? (
          <div className="mt-5">
            <ProductGrid products={favoriteProducts} cols="xl:grid-cols-3" />
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-line bg-card p-8 text-center">
            <Icon name="heart" className="mx-auto h-8 w-8 text-mute" />
            <p className="mt-2 font-semibold">No favorites saved yet</p>
            <p className="mt-1 text-sm text-mute">Tap the heart on a product to add it here.</p>
            <Link to="/shop" className="btn-primary mt-4 inline-flex h-10 items-center px-4 text-sm">
              Find a favorite
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
