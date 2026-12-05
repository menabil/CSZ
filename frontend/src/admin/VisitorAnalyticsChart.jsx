import { useEffect, useRef, useState } from "react";
import Icon from "../components/Icon";
import { api } from "../services/api";

const ROLES = [
  { key: "guest", label: "Guest", color: "#64748b" },
  { key: "user", label: "User", color: "#10b981" },
  { key: "moderator", label: "Moderator", color: "#8b5cf6" },
  { key: "admin", label: "Admin", color: "#3b82f6" },
];

const RANGES = [
  { value: "1h", label: "Last 1 hour" },
  { value: "6h", label: "Last 6 hours" },
  { value: "12h", label: "Last 12 hours" },
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "14d", label: "Last 14 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];

const RANGE_INTERVALS = {
  "1h": { count: 12, stepMs: 5 * 60 * 1000 },
  "6h": { count: 6, stepMs: 60 * 60 * 1000 },
  "12h": { count: 12, stepMs: 60 * 60 * 1000 },
  "24h": { count: 24, stepMs: 60 * 60 * 1000 },
  "7d": { count: 7, stepMs: 24 * 60 * 60 * 1000 },
  "14d": { count: 14, stepMs: 24 * 60 * 60 * 1000 },
  "30d": { count: 30, stepMs: 24 * 60 * 60 * 1000 },
  "90d": { count: 90, stepMs: 24 * 60 * 60 * 1000 },
};

const CHART = { width: 720, height: 260, left: 42, right: 16, top: 16, bottom: 30 };

const normalizeSeries = (series, range, active) => {
  if (!series.length) return series;

  const { count, stepMs } = RANGE_INTERVALS[range];
  const lastTimestamp = Date.parse(series[series.length - 1].timestamp);
  const seriesByTimestamp = new Map(
    series.map((point) => [Date.parse(point.timestamp), point])
  );
  const firstTimestamp = lastTimestamp - count * stepMs;

  return Array.from({ length: count + 1 }, (_, index) => {
    const timestamp = firstTimestamp + index * stepMs;
    const point = seriesByTimestamp.get(timestamp);
    return {
      timestamp: new Date(timestamp).toISOString(),
      guest: point?.guest || 0,
      user: point?.user || 0,
      moderator: point?.moderator || 0,
      admin: point?.admin || 0,
      ...(index === count ? active : {}),
    };
  });
};

const formatAxisLabel = (timestamp, range) => {
  const date = new Date(timestamp);
  if (["1h", "6h", "12h", "24h"].includes(range)) {
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      ...(range === "1h" ? { minute: "2-digit" } : {}),
    });
  }
  if (range === "1y") {
    return date.toLocaleDateString(undefined, { month: "short" });
  }
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function VisitorAnalyticsChart() {
  const [range, setRange] = useState("24h");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryToken, setRetryToken] = useState(0);
  const chartRef = useRef(null);
  const [chartWidth, setChartWidth] = useState(CHART.width);
  const hasChartData = data !== null;

  useEffect(() => {
    const svg = chartRef.current;
    if (!svg || typeof ResizeObserver === "undefined") return undefined;

    const updateWidth = () => {
      if (svg.clientWidth && svg.clientHeight) {
        setChartWidth((svg.clientWidth * CHART.height) / svg.clientHeight);
      }
    };
    const observer = new ResizeObserver(updateWidth);
    observer.observe(svg);
    updateWidth();

    return () => observer.disconnect();
  }, [hasChartData]);

  useEffect(() => {
    let cancelled = false;
    let refreshTimeout;
    let requestSucceeded = false;
    setLoading(true);
    setData(null);
    setError("");

    const loadStats = async () => {
      requestSucceeded = false;
      try {
        const result = await api.analytics.getVisitorStats(range);
        if (!result?.success) throw new Error(result?.message || "Could not load visitor analytics");
        if (!cancelled) {
          setData({
            ...result,
            series: normalizeSeries(result.series || [], range, result.active || {}),
          });
          requestSucceeded = true;
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError.status === 404
              ? "The running backend is missing the analytics route. Restart the backend, then retry."
              : requestError.message || "Could not load visitor analytics."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          if (requestSucceeded) {
            refreshTimeout = window.setTimeout(loadStats, 15 * 1000);
          }
        }
      }
    };

    loadStats();
    return () => {
      cancelled = true;
      window.clearTimeout(refreshTimeout);
    };
  }, [range, retryToken]);

  const series = data?.series || [];
  const chart = { ...CHART, width: chartWidth };
  const plotWidth = chart.width - chart.left - chart.right;
  const plotHeight = CHART.height - CHART.top - CHART.bottom;
  const maxValue = Math.max(
    1,
    ...series.flatMap((point) => ROLES.map((role) => point[role.key] || 0))
  );
  const xForIndex = (index) =>
    chart.left + (series.length <= 1 ? plotWidth / 2 : (index / (series.length - 1)) * plotWidth);
  const yForValue = (value) => CHART.top + plotHeight - ((value || 0) / maxValue) * plotHeight;
  const yTickCount = Math.min(7, maxValue + 1);
  const yTickValues = Array.from({ length: yTickCount }, (_, index) =>
    Math.round((index * maxValue) / (yTickCount - 1))
  ).reverse();
  const xTickCount = Math.min(8, series.length);
  const xTickIndexes = Array.from({ length: xTickCount }, (_, index) =>
    xTickCount <= 1 ? 0 : Math.round((index * (series.length - 1)) / (xTickCount - 1))
  );

  return (
    <section className="min-w-0 rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold sm:text-lg">Website Visitors</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-semibold text-green-600 dark:text-green-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
              LIVE
            </span>
          </div>
          <p className="mt-1 text-xs text-mute">
            Active viewers by account type, sampled every 5 minutes across the selected period.
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-300/60 bg-amber-500/5 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-2">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">Visitor analytics is unavailable</p>
              <p className="mt-0.5 break-words text-xs text-mute">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRetryToken((token) => token + 1)}
            className="btn-outline inline-flex h-9 w-full shrink-0 items-center justify-center gap-2 px-3 text-xs sm:w-auto"
          >
            <Icon name="refresh" className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {data && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
            <div className="rounded-xl bg-tile/60 p-3">
              <div className="text-[10px] font-semibold uppercase text-mute">Total visits</div>
              <div className="mt-1 text-2xl font-bold">{data.totalVisits}</div>
            </div>
            {ROLES.map((role) => (
              <div key={role.key} className="rounded-xl bg-tile/60 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-mute">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: role.color }} />
                  {role.label} now
                </div>
                <div className="mt-1 text-2xl font-bold">{data.active[role.key]}</div>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <svg
              ref={chartRef}
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              className="block h-56 w-full overflow-visible"
              role="img"
              aria-label={`Visitor sessions by role, ${RANGES.find((option) => option.value === range)?.label}`}
            >
              {yTickValues.map((value) => {
                const y = yForValue(value);
                return (
                  <g key={value}>
                    <line x1={chart.left} x2={chart.width - chart.right} y1={y} y2={y} stroke="currentColor" strokeOpacity="0.12" />
                    <text x={chart.left - 8} y={y + 4} textAnchor="end" fill="currentColor" opacity="0.55" fontSize="10">
                      {value}
                    </text>
                  </g>
                );
              })}
              {series.length > 0 && xTickIndexes.map((index) => {
                const x = xForIndex(index);
                return (
                  <text
                    key={index}
                    x={x}
                    y={CHART.height - 5}
                    textAnchor={index === 0 ? "start" : index === series.length - 1 ? "end" : "middle"}
                    fill="currentColor"
                    opacity="0.55"
                    fontSize="10"
                  >
                    {formatAxisLabel(series[index].timestamp, range)}
                  </text>
                );
              })}
              {ROLES.map((role) => (
                <polyline
                  key={role.key}
                  points={series.map((point, index) => `${xForIndex(index)},${yForValue(point[role.key])}`).join(" ")}
                  fill="none"
                  stroke={role.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          </div>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex w-full items-center gap-2 text-xs font-medium text-mute sm:w-auto sm:shrink-0">
              <span className="shrink-0">Period</span>
              <select
                value={range}
                onChange={(event) => setRange(event.target.value)}
                className="input h-9 w-full min-w-0 flex-1 text-xs sm:w-44 sm:flex-none"
                aria-label="Visitor chart period"
              >
                {RANGES.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-mute">
              {ROLES.map((role) => (
                <span key={role.key} className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: role.color }} />
                  {role.label}
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      {loading && !data && (
        <div className="py-12 text-center text-sm text-mute">Loading visitor analytics...</div>
      )}
    </section>
  );
}
