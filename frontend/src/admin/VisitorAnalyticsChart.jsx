import { useEffect, useRef, useState } from "react";
import Icon from "../components/Icon";
import { api } from "../services/api";

const ROLES = [
  { key: "guest", label: "Guest", color: "#64748b" },
  { key: "user", label: "Signed-in users", color: "#10b981" },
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

function VisitorRoleChart({ role, series, range, periodCount }) {
  const chartRef = useRef(null);
  const [chartWidth, setChartWidth] = useState(360);
  const [hoverIndex, setHoverIndex] = useState(null);
  const chart = { width: chartWidth, height: 150, left: 30, right: 12, top: 10, bottom: 24 };
  const plotWidth = chart.width - chart.left - chart.right;
  const plotHeight = chart.height - chart.top - chart.bottom;
  const maxValue = Math.max(1, ...series.map((point) => point[role.key] || 0));
  const xForIndex = (index) =>
    chart.left + (series.length <= 1 ? plotWidth / 2 : (index / (series.length - 1)) * plotWidth);
  const yForValue = (value) => chart.top + plotHeight - ((value || 0) / maxValue) * plotHeight;
  const tickCount = Math.min(8, series.length);
  const tickIndexes = Array.from({ length: tickCount }, (_, index) =>
    tickCount <= 1 ? 0 : Math.round((index * (series.length - 1)) / (tickCount - 1))
  );

  useEffect(() => {
    const svg = chartRef.current;
    if (!svg || typeof ResizeObserver === "undefined") return undefined;

    const updateWidth = () => {
      if (svg.clientWidth) setChartWidth(svg.clientWidth);
    };
    const observer = new ResizeObserver(updateWidth);
    observer.observe(svg);
    updateWidth();
    return () => observer.disconnect();
  }, []);

  const setHoveredIndex = (event, index) => {
    const svg = chartRef.current;
    const rect = svg?.getBoundingClientRect();
    if (!rect?.width || !series.length) return;

    if (typeof index === "number") {
      setHoverIndex(index);
      return;
    }

    const pointerX = ((event.clientX - rect.left) / rect.width) * chart.width;
    setHoverIndex(
      Math.max(
        0,
        Math.min(
          series.length - 1,
          Math.round(((pointerX - chart.left) / plotWidth) * (series.length - 1))
        )
      )
    );
  };

  const hoveredPoint = hoverIndex === null ? null : series[hoverIndex];

  return (
    <article className="min-w-0 rounded-xl border border-line/60 bg-tile/20 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: role.color }} />
          <h3 className="truncate text-sm font-semibold">{role.label}</h3>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xl font-bold tabular-nums" style={{ color: role.color }}>
            {periodCount}
          </div>
          <div className="text-[10px] text-mute">visitors this period</div>
        </div>
      </div>

      <svg
        ref={chartRef}
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="mt-2 block h-36 w-full"
        role="img"
        aria-label={`${role.label} visitor activity for ${RANGES.find((option) => option.value === range)?.label}`}
        onPointerLeave={() => setHoverIndex(null)}
      >
        {[0, maxValue].map((value) => {
          const y = yForValue(value);
          return (
            <g key={value}>
              <line
                x1={chart.left}
                x2={chart.width - chart.right}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.12"
              />
              <text
                x={chart.left - 6}
                y={y + 3}
                textAnchor="end"
                fill="currentColor"
                opacity="0.55"
                fontSize="9"
              >
                {value}
              </text>
            </g>
          );
        })}
        {tickIndexes.map((index) => (
          <text
            key={index}
            x={xForIndex(index)}
            y={chart.height - 4}
            textAnchor={index === 0 ? "start" : index === series.length - 1 ? "end" : "middle"}
            fill="currentColor"
            opacity="0.55"
            fontSize="9"
          >
            {formatAxisLabel(series[index].timestamp, range)}
          </text>
        ))}
        {hoverIndex !== null && (
          <line
            x1={xForIndex(hoverIndex)}
            x2={xForIndex(hoverIndex)}
            y1={chart.top}
            y2={chart.height - chart.bottom}
            stroke="currentColor"
            strokeOpacity="0.2"
          />
        )}
        <polyline
          points={series.map((point, index) => `${xForIndex(index)},${yForValue(point[role.key])}`).join(" ")}
          fill="none"
          stroke={role.color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {series.length > 0 && (
          <polyline
            points={series.map((point, index) => `${xForIndex(index)},${yForValue(point[role.key])}`).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="stroke"
            className="cursor-crosshair"
            onPointerMove={(event) => setHoveredIndex(event)}
          />
        )}
        {series.map((point, index) => point[role.key] > 0 && (
          <circle
            key={index}
            cx={xForIndex(index)}
            cy={yForValue(point[role.key])}
            r={hoverIndex === index ? 4 : 2.5}
            fill={role.color}
            stroke="currentColor"
            strokeOpacity="0.65"
            strokeWidth="1"
            className="cursor-pointer"
            aria-label={`${role.label}: ${point[role.key]} visitors at ${formatAxisLabel(point.timestamp, range)}`}
            onPointerEnter={(event) => setHoveredIndex(event, index)}
            onPointerMove={(event) => setHoveredIndex(event, index)}
          />
        ))}
        {hoveredPoint && (
          <circle
            cx={xForIndex(hoverIndex)}
            cy={yForValue(hoveredPoint[role.key])}
            r="4"
            fill={role.color}
            stroke="currentColor"
            strokeWidth="1.5"
            pointerEvents="none"
          />
        )}
      </svg>

      <div className="mt-1 flex min-h-9 items-center justify-between gap-2 rounded-lg bg-card/60 px-2.5 py-1.5 text-xs">
        {hoveredPoint ? (
          <>
            <span className="truncate text-mute">{formatAxisLabel(hoveredPoint.timestamp, range)}</span>
            <span className="shrink-0 font-semibold tabular-nums" style={{ color: role.color }}>
              {hoveredPoint[role.key]} visitors
            </span>
          </>
        ) : (
          <span className="text-mute">Hover over the chart for details</span>
        )}
      </div>
    </article>
  );
}

export default function VisitorAnalyticsChart() {
  const [range, setRange] = useState("24h");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryToken, setRetryToken] = useState(0);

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
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        const result = await api.analytics.getVisitorStats(range, timeZone);
        if (!result?.success) throw new Error(result?.message || "Could not load visitor analytics");
        if (!cancelled) {
          setData({
            ...result,
            series: result.series || [],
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

  return (
    <section className="min-w-0 rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold sm:text-lg">Website Visitors</h2>
          </div>
          <p className="mt-1 text-xs text-mute">
            Unique visitors over the selected period. Admin and moderator accounts are included with signed-in users.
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
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line/60 bg-tile/50 p-4">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-mute">
                Total visitors
              </div>
              <div className="mt-1 text-3xl font-bold tabular-nums">{data.totalVisits}</div>
              <div className="mt-0.5 text-xs text-mute">
                Unique visitors during {RANGES.find((option) => option.value === range)?.label.toLowerCase()}
              </div>
            </div>
            <div className="rounded-full border border-line/60 bg-card px-3 py-1.5 text-xs font-medium text-mute">
              {RANGES.find((option) => option.value === range)?.label}
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-3">
              <h3 className="text-sm font-bold">Unique visitors by identity</h3>
              <p className="mt-0.5 text-xs text-mute">
                Returning visitors are counted once. Admins and moderators are grouped with signed-in users.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ROLES.map((role) => (
                <VisitorRoleChart
                  key={role.key}
                  role={role}
                  series={series}
                  range={range}
                  periodCount={series.reduce((total, point) => total + (point[role.key] || 0), 0)}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-line/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold">Time period</div>
              <div className="text-xs text-mute">Choose the history shown in each chart.</div>
            </div>
            <select
              value={range}
              onChange={(event) => setRange(event.target.value)}
              className="input h-10 w-full text-sm sm:w-52"
              aria-label="Visitor chart period"
            >
              {RANGES.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </>
      )}

      {loading && !data && (
        <div className="mt-4 animate-pulse">
          <div className="h-24 rounded-xl bg-tile/50" />
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="h-44 rounded-xl bg-tile/40" />
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-mute">Loading visitor analytics...</p>
        </div>
      )}
    </section>
  );
}
