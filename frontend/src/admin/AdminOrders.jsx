import { useState } from "react";
import Icon from "../components/Icon";
import { useStore } from "../context/StoreContext";
import { money } from "../utils/format";
import { categoryImages } from "../assets/images";

const STATUSES = ["All", "Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

export default function AdminOrders() {
  const { orders, updateOrderStatus, deleteOrder } = useStore();
  const [filterStatus, setFilterStatus] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = filterStatus === "All" || o.status === filterStatus;
    const matchesPayment = paymentFilter === "All" || o.payment === paymentFilter;
    const parsedDate = o.createdAt ? new Date(o.createdAt) : null;
    const orderDay = parsedDate && !Number.isNaN(parsedDate.getTime())
      ? `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, "0")}-${String(parsedDate.getDate()).padStart(2, "0")}`
      : "";
    const matchesDate = (!dateFrom || orderDay >= dateFrom) && (!dateTo || orderDay <= dateTo);
    const term = search.toLowerCase();
    const matchesSearch =
      !search ||
      o.id.toLowerCase().includes(term) ||
      o.customer?.name?.toLowerCase().includes(term) ||
      o.customer?.phone?.toLowerCase().includes(term) ||
      o.customer?.city?.toLowerCase().includes(term) ||
      o.customer?.email?.toLowerCase().includes(term) ||
      o.items?.some((i) => i.name.toLowerCase().includes(term));
    return matchesStatus && matchesPayment && matchesDate && matchesSearch;
  });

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

  const formatDate = (isoString) => {
    if (!isoString) return "N/A";
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Customer Orders</h1>
          <p className="mt-1 text-sm text-mute">
            Review incoming orders, process shipments, and view customer purchase details.
          </p>
        </div>
        <div className="text-sm font-medium text-mute">
          Total: <b className="text-ink">{orders.length}</b> orders
        </div>
      </div>

      {/* Controls: Search & Status Filters */}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Filter Tabs */}
          <div className="flex w-full max-w-full gap-1.5 overflow-x-auto whitespace-nowrap rounded-xl border border-line bg-card p-1 no-scrollbar lg:w-auto lg:flex-wrap lg:overflow-visible">
          {STATUSES.map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterStatus === st
                  ? "bg-brand text-onbrand shadow-soft"
                  : "text-mute hover:text-ink hover:bg-tile"
              }`}
            >
              {st}
              {st !== "All" && (
                <span className="ml-1.5 opacity-70">
                  ({orders.filter((o) => o.status === st).length})
                </span>
              )}
            </button>
          ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full min-w-0 lg:w-72 lg:shrink-0">
            <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, name, phone, item…"
              className="input h-10 w-full pl-9 text-xs"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="input col-span-2 h-9 w-full min-w-0 text-xs sm:col-span-1 sm:w-auto"
            aria-label="Filter orders by payment method"
          >
            <option value="All">All Payment Methods</option>
            <option value="cod">Cash on delivery</option>
            <option value="bkash">bKash</option>
            <option value="card">Card</option>
          </select>
          <label className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-xs text-mute">
            From
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="input h-9 w-full min-w-0 text-xs sm:w-auto"
              aria-label="Orders from date"
            />
          </label>
          <label className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-xs text-mute">
            To
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="input h-9 w-full min-w-0 text-xs sm:w-auto"
              aria-label="Orders to date"
            />
          </label>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-soft">
        {filteredOrders.length === 0 ? (
          <div className="py-16 text-center">
            <Icon name="bag" className="mx-auto h-10 w-10 text-mute/50" />
            <p className="mt-3 font-semibold">No orders found</p>
            <p className="mt-1 text-xs text-mute">
              {search || filterStatus !== "All"
                ? "Try adjusting your search query or filter"
                : "When customers place orders from the cart, they will appear here live."}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3 p-3 lg:hidden">
              {filteredOrders.map((ord) => (
                <article key={ord.id} className="space-y-3 rounded-xl border border-line p-3 sm:p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="block max-w-full break-all text-left font-mono text-sm font-semibold text-brand hover:underline"
                      >
                        {ord.id}
                      </button>
                      <div className="text-[11px] font-normal uppercase text-mute">{ord.payment}</div>
                    </div>
                    <div className="shrink-0 text-right text-xs text-mute">{formatDate(ord.createdAt)}</div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-y border-line py-3 text-xs">
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase text-mute">Customer</div>
                      <div className="truncate font-semibold">{ord.customer?.name || "Customer"}</div>
                      <div className="truncate text-mute">{ord.customer?.phone}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase text-mute">Items</div>
                      <div className="font-medium">{ord.items?.length || 0} item(s)</div>
                      <div className="truncate text-mute">{ord.items?.map((item) => item.name).join(", ")}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase text-mute">Total</div>
                      <div className="font-bold">{money(ord.total)}</div>
                    </div>
                    <div className="min-w-0">
                      <label htmlFor={`mobile-order-status-${ord.id}`} className="text-[10px] font-semibold uppercase text-mute">
                        Status
                      </label>
                      <select
                        id={`mobile-order-status-${ord.id}`}
                        value={ord.status}
                        onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                        className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-xs font-semibold focus:outline-none ${statusColor(ord.status)}`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setSelectedOrder(ord)}
                      className="btn-outline h-8 px-3 text-xs font-medium"
                    >
                      View details
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete order ${ord.id}?`)) {
                          deleteOrder(ord.id);
                        }
                      }}
                      className="btn-outline grid h-8 w-8 place-items-center text-mute hover:text-red-500"
                      title="Delete order"
                      aria-label={`Delete order ${ord.id}`}
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-line bg-tile/40 text-xs font-semibold uppercase text-mute">
                <tr>
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Items</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="transition hover:bg-tile/30">
                    <td className="px-5 py-4 font-semibold text-brand">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="hover:underline font-mono"
                      >
                        {ord.id}
                      </button>
                      <div className="text-[11px] font-normal uppercase text-mute">
                        {ord.payment}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-mute whitespace-nowrap">
                      {formatDate(ord.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold">{ord.customer?.name || "Customer"}</div>
                      <div className="text-xs text-mute">{ord.customer?.phone}</div>
                      <div className="text-xs text-mute truncate max-w-[160px]">
                        {ord.customer?.city}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <div className="font-medium text-ink">
                        {ord.items?.length || 0} item(s)
                      </div>
                      <div className="text-mute truncate max-w-[180px]">
                        {ord.items?.map((i) => `${i.name} (${i.qty})`).join(", ")}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-bold text-ink whitespace-nowrap">
                      {money(ord.total)}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={ord.status}
                        onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusColor(
                          ord.status
                        )}`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedOrder(ord)}
                          className="btn-outline h-8 px-2.5 text-xs font-medium"
                          title="View order details"
                        >
                          View
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete order ${ord.id}?`)) {
                              deleteOrder(ord.id);
                            }
                          }}
                          className="btn-outline h-8 w-8 px-0 text-mute hover:text-red-500"
                          title="Delete order"
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-2 sm:p-4">
          <div className="relative my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-card p-4 shadow-lift sm:rounded-3xl sm:p-6 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setSelectedOrder(null)}
              className="absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-lg hover:bg-tile text-mute hover:text-ink"
            >
              <Icon name="x" className="h-5 w-5" />
            </button>

            {/* Modal Header */}
            <div className="flex min-w-0 items-center gap-3 pr-10">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand">
                <Icon name="bag" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-bold sm:text-xl">Order Details</h2>
                <p className="break-words text-xs text-mute font-mono">
                  {selectedOrder.id} • Placed {formatDate(selectedOrder.createdAt)}
                </p>
              </div>
            </div>

            {/* Status Change Bar */}
            <div className="mt-5 flex flex-col gap-2 rounded-xl bg-tile p-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs font-semibold text-mute">Order Status:</span>
              <div className="flex items-center gap-2">
                <select
                  value={selectedOrder.status}
                  onChange={(e) => {
                    updateOrderStatus(selectedOrder.id, e.target.value);
                    setSelectedOrder({ ...selectedOrder, status: e.target.value });
                  }}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${statusColor(
                    selectedOrder.status
                  )}`}
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Customer & Shipping Info */}
            <div className="mt-5 grid gap-4 rounded-xl border border-line p-4 text-xs sm:grid-cols-2">
              <div>
                <div className="font-semibold text-mute uppercase tracking-wider text-[10px]">
                  Customer Contact
                </div>
                <div className="mt-1 break-words font-semibold text-sm text-ink">
                  {selectedOrder.customer?.name}
                </div>
                <div className="mt-0.5 text-mute">{selectedOrder.customer?.phone}</div>
                <div className="break-all text-mute">{selectedOrder.customer?.email}</div>
              </div>
              <div>
                <div className="font-semibold text-mute uppercase tracking-wider text-[10px]">
                  Delivery Address
                </div>
                <div className="mt-1 break-words text-ink">{selectedOrder.customer?.address}</div>
                <div className="text-mute">
                  {selectedOrder.customer?.city}{" "}
                  {selectedOrder.customer?.postcode && `(${selectedOrder.customer?.postcode})`}
                </div>
                <div className="text-mute uppercase text-[10px] mt-1 font-semibold">
                  Payment: {selectedOrder.payment}
                </div>
              </div>
              {selectedOrder.customer?.note && (
                <div className="sm:col-span-2 rounded-lg bg-tile/70 p-2 text-mute">
                  <b>Customer Note:</b> {selectedOrder.customer.note}
                </div>
              )}
            </div>

            {/* Purchased Items List */}
            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-mute mb-2">
                Purchased Products ({selectedOrder.items?.length || 0})
              </div>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {selectedOrder.items?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 p-2.5 sm:items-center sm:gap-3 sm:p-3">
                    <img
                      src={item.image || categoryImages[item.category] || categoryImages["Processors"]}
                      alt=""
                      className="h-12 w-12 rounded-lg bg-tile object-contain p-1"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="font-semibold text-ink leading-tight">{item.name}</div>
                      <div className="text-mute">{item.spec || item.category}</div>
                      <div className="mt-0.5 text-mute">
                        {money(item.price)} × {item.qty}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-xs font-bold text-ink sm:text-sm">
                      {money(item.price * item.qty)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Payment Summary */}
            <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-xs">
              <div className="flex justify-between text-mute">
                <span>Subtotal</span>
                <span>{money(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-mute">
                <span>Shipping Fee</span>
                <span>{selectedOrder.shipping === 0 ? "Free" : money(selectedOrder.shipping)}</span>
              </div>
              <div className="flex justify-between pt-1 text-base font-bold text-ink">
                <span>Total Amount</span>
                <span className="text-brand">{money(selectedOrder.total)}</span>
              </div>
            </div>

            {/* Close Button */}
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedOrder(null)}
                className="btn-primary h-10 px-5 text-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
