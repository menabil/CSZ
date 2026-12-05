import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import { useStore } from "../context/StoreContext";
import { money } from "../utils/format";
import VisitorAnalyticsChart from "./VisitorAnalyticsChart";

export default function AdminDashboard() {
  const { stats, orders, products, updateProductStock, resetStore } = useStore();

  const handleQuickRestock = (productId, currentStock) => {
    updateProductStock(productId, currentStock + 5);
  };

  const handleReset = () => {
    if (window.confirm("Are you sure you want to reset all store data to initial demo products and orders?")) {
      resetStore();
    }
  };

  const recentOrders = orders.slice(0, 5);
  const lowOrOutStock = products.filter((p) => p.stock <= 5).slice(0, 5);

  const statusColor = (status) => {
    switch (status) {
      case "Pending":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800";
      case "Processing":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "Shipped":
        return "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800";
      case "Delivered":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "Cancelled":
        return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      default:
        return "bg-tile text-mute border-line";
    }
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Sales & Store Dashboard</h1>
          <p className="mt-1 text-sm text-mute">
            Live overview of sales, customer orders, and warehouse inventory.
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
          <Link to="/admin/orders" className="btn-primary inline-flex h-10 flex-1 items-center justify-center gap-2 px-4 text-sm sm:flex-none">
            <Icon name="bag" className="h-4 w-4" /> View Orders
          </Link>
          <button
            onClick={handleReset}
            className="btn-outline h-10 shrink-0 px-3 text-sm text-mute hover:text-rose-500"
            title="Reset store to default demo state"
          >
            <Icon name="refresh" className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {/* Total Revenue */}
        <div className="min-w-0 rounded-2xl border border-line bg-card p-3 shadow-soft sm:p-5">
          <div className="flex items-start justify-between gap-1">
            <span className="min-w-0 text-[10px] font-semibold uppercase leading-4 tracking-wider text-mute sm:text-xs">Total Sales Revenue</span>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-green-500/10 text-green-600 dark:text-green-400 sm:h-10 sm:w-10 sm:rounded-xl">
              <Icon name="dollar" className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
          </div>
          <div className="mt-3 break-all text-xl font-bold sm:break-words sm:text-3xl">{money(stats.totalRevenue)}</div>
          <p className="mt-1 text-xs text-mute">Excluding cancelled orders</p>
        </div>

        {/* Total Orders */}
        <div className="min-w-0 rounded-2xl border border-line bg-card p-3 shadow-soft sm:p-5">
          <div className="flex items-start justify-between gap-1">
            <span className="min-w-0 text-[10px] font-semibold uppercase leading-4 tracking-wider text-mute sm:text-xs">Total Orders</span>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-500/10 text-brand sm:h-10 sm:w-10 sm:rounded-xl">
              <Icon name="bag" className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-bold sm:text-3xl">{stats.totalOrders}</span>
            {stats.pendingCount > 0 && (
              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                {stats.pendingCount} pending
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-mute">{stats.deliveredCount} completed delivery</p>
        </div>

        {/* Units Sold */}
        <div className="min-w-0 rounded-2xl border border-line bg-card p-3 shadow-soft sm:p-5">
          <div className="flex items-start justify-between gap-1">
            <span className="min-w-0 text-[10px] font-semibold uppercase leading-4 tracking-wider text-mute sm:text-xs">Products Sold</span>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 sm:h-10 sm:w-10 sm:rounded-xl">
              <Icon name="chart" className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold sm:text-3xl">{stats.totalUnitsSold} <span className="text-sm font-normal text-mute">items</span></div>
          <p className="mt-1 text-xs text-mute">Across all placed orders</p>
        </div>

        {/* Stock Alerts */}
        <div className="min-w-0 rounded-2xl border border-line bg-card p-3 shadow-soft sm:p-5">
          <div className="flex items-start justify-between gap-1">
            <span className="min-w-0 text-[10px] font-semibold uppercase leading-4 tracking-wider text-mute sm:text-xs">Inventory Alerts</span>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${
              stats.outOfStockCount > 0 ? "bg-red-500/10 text-red-500" : "bg-amber-500/10 text-amber-500"
            }`}>
              <Icon name="alert" className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1">
            <span className="text-2xl font-bold text-red-500 sm:text-3xl">{stats.outOfStockCount}</span>
            <span className="text-2xl font-bold text-amber-500 sm:text-3xl">{stats.lowStockCount}</span>
            <span className="text-xs font-medium text-mute">out of stock</span>
            <span className="text-xs font-medium text-mute">low stock</span>
          </div>
          <p className="mt-1 text-xs text-mute">Total catalog: {products.length} products</p>
        </div>
      </div>

      {/* Order Status Distribution Bar */}
      <div className="rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
        <h2 className="text-base font-semibold">Order Fulfillment Status</h2>
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-tile">
          {stats.totalOrders > 0 ? (
            <>
              <div
                style={{ width: `${(stats.deliveredCount / stats.totalOrders) * 100}%` }}
                className="bg-emerald-500"
                title={`Delivered: ${stats.deliveredCount}`}
              />
              <div
                style={{ width: `${(stats.shippedCount / stats.totalOrders) * 100}%` }}
                className="bg-purple-500"
                title={`Shipped: ${stats.shippedCount}`}
              />
              <div
                style={{ width: `${(stats.processingCount / stats.totalOrders) * 100}%` }}
                className="bg-blue-500"
                title={`Processing: ${stats.processingCount}`}
              />
              <div
                style={{ width: `${(stats.pendingCount / stats.totalOrders) * 100}%` }}
                className="bg-amber-500"
                title={`Pending: ${stats.pendingCount}`}
              />
              <div
                style={{ width: `${(stats.cancelledCount / stats.totalOrders) * 100}%` }}
                className="bg-rose-500"
                title={`Cancelled: ${stats.cancelledCount}`}
              />
            </>
          ) : (
            <div className="w-full bg-tile" />
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-mute">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Delivered ({stats.deliveredCount})</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-purple-500" /> Shipped ({stats.shippedCount})</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Processing ({stats.processingCount})</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Pending ({stats.pendingCount})</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Cancelled ({stats.cancelledCount})</span>
        </div>
      </div>

      <VisitorAnalyticsChart />

      <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-3 lg:gap-8">
        {/* Recent Orders Section (2 cols) */}
        <div className="min-w-0 rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold sm:text-lg">Recent Customer Orders</h2>
              <p className="text-xs text-mute">Latest orders received from customer cart checkout</p>
            </div>
            <Link to="/admin/orders" className="shrink-0 text-xs font-semibold text-brand hover:underline">
              View all ({orders.length}) →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="py-12 text-center text-sm text-mute">No orders placed yet.</div>
          ) : (
            <>
              <div className="space-y-2 lg:hidden">
                {recentOrders.map((ord) => (
                  <article key={ord.id} className="rounded-xl border border-line p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link to="/admin/orders" className="block break-all text-sm font-semibold text-brand hover:underline">
                          {ord.id}
                        </Link>
                        <div className="truncate text-xs font-medium">{ord.customer?.name || "Customer"}</div>
                        <div className="truncate text-[11px] text-mute">{ord.customer?.city || "Online"}</div>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusColor(ord.status)}`}>
                        {ord.status}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-xs">
                      <span className="text-mute">{ord.items?.length || 0} part(s)</span>
                      <span className="font-semibold">{money(ord.total)}</span>
                    </div>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs font-semibold uppercase text-mute">
                      <th className="pb-3">Order ID</th>
                      <th className="pb-3">Customer</th>
                      <th className="pb-3">Items</th>
                      <th className="pb-3">Total</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {recentOrders.map((ord) => (
                      <tr key={ord.id} className="transition hover:bg-tile/40">
                        <td className="max-w-32 py-3 font-semibold text-brand">
                          <Link to="/admin/orders" className="block truncate hover:underline">{ord.id}</Link>
                        </td>
                        <td className="max-w-40 py-3 font-medium">
                          <div>{ord.customer?.name || "Customer"}</div>
                          <div className="text-xs text-mute">{ord.customer?.city || "Online"}</div>
                        </td>
                        <td className="py-3 text-xs text-mute">
                          {ord.items?.length || 0} part(s)
                        </td>
                        <td className="py-3 font-semibold">{money(ord.total)}</td>
                        <td className="py-3">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusColor(ord.status)}`}>
                            {ord.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Low Stock Alerts & Quick Restock (1 col) */}
        <div className="min-w-0 rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold sm:text-lg">Stock Watch</h2>
              <p className="text-xs text-mute">Needs restock soon</p>
            </div>
            <Link to="/admin/products" className="text-xs font-semibold text-brand hover:underline">
              Manage inventory →
            </Link>
          </div>

          {lowOrOutStock.length === 0 ? (
            <div className="py-8 text-center text-xs text-green-600 dark:text-green-400">
              All items currently have healthy stock levels!
            </div>
          ) : (
            <div className="space-y-3">
              {lowOrOutStock.map((prod) => (
                <div key={prod.id} className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-line/60 bg-tile/30 p-2.5">
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="truncate text-xs font-semibold text-ink">{prod.name}</div>
                    <div className="truncate text-[11px] text-mute">{prod.category} • {money(prod.price)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${
                      prod.stock === 0 ? "bg-red-500/10 text-red-600" : "bg-amber-500/10 text-amber-600"
                    }`}>
                      {prod.stock === 0 ? "Out" : `${prod.stock} left`}
                    </span>
                    <button
                      onClick={() => handleQuickRestock(prod.id, prod.stock)}
                      className="btn-outline h-7 px-2 text-xs font-semibold"
                      title="Add 5 units to stock"
                    >
                      +5
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
