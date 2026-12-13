import { useState, useId } from "react";
import Icon from "./Icon";

/**
 * Fritsch-Carlson Monotone Cubic Spline Interpolation.
 * Guarantees C1 continuity, strictly monotonic behavior (no overshoots, no loops),
 * matching D3's d3.curveMonotoneX for Spline Area Charts.
 */
function buildMonotoneSplinePath(points, xFn, yFn) {
  if (!points || points.length === 0) return "";
  if (points.length === 1) return `M ${xFn(points[0].t)} ${yFn(points[0].v)}`;

  const pts = points.map((p) => ({
    x: xFn(p.t),
    y: yFn(p.v),
  }));

  const n = pts.length;

  const deltas = new Array(n - 1);
  const dxs = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    dxs[i] = pts[i + 1].x - pts[i].x;
    deltas[i] = dxs[i] === 0 ? 0 : (pts[i + 1].y - pts[i].y) / dxs[i];
  }

  const m = new Array(n);
  m[0] = deltas[0];
  m[n - 1] = deltas[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (deltas[i - 1] * deltas[i] <= 0) {
      m[i] = 0;
    } else {
      m[i] = (deltas[i - 1] + deltas[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (deltas[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const alpha = m[i] / deltas[i];
      const beta = m[i + 1] / deltas[i];
      const dist = alpha * alpha + beta * beta;
      if (dist > 9) {
        const tau = 3 / Math.sqrt(dist);
        m[i] = tau * alpha * deltas[i];
        m[i + 1] = tau * beta * deltas[i];
      }
    }
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dxs[i];
    const cp1x = pts[i].x + h / 3;
    const cp1y = pts[i].y + (m[i] * h) / 3;
    const cp2x = pts[i + 1].x - h / 3;
    const cp2y = pts[i + 1].y - (m[i + 1] * h) / 3;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`;
  }

  return d;
}

/**
 * Builds the closed polygon path for the area gradient fill under the spline curve.
 */
function buildMonotoneAreaPath(points, xFn, yFn, baselineY) {
  if (!points || points.length === 0) return "";
  const splineLine = buildMonotoneSplinePath(points, xFn, yFn);
  const firstX = xFn(points[0].t).toFixed(1);
  const lastX = xFn(points[points.length - 1].t).toFixed(1);
  return `${splineLine} L ${lastX} ${baselineY} L ${firstX} ${baselineY} Z`;
}

const DEFAULT_TIME_RANGES = [
  { value: "15m", label: "Last 15 minutes" },
  { value: "30m", label: "Last 30 minutes" },
  { value: "1h", label: "Last 1 hour" },
  { value: "6h", label: "Last 6 hours" },
  { value: "12h", label: "Last 12 hours" },
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
];

export default function MetricChart({
  title,
  currentData = [],
  previousData = [],
  color = "#38bdf8",
  gradientId,
  showCompare = false,
  isLoading = false,
  metricKey,
  timeRange,
  onTimeRangeChange,
  onCompareToggle,
  showControls = true,
  height = 210,
  emptyMessage,
  actionHint,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const uid = useId().replace(/:/g, "_");
  const gradId = gradientId || `grad_${uid}`;

  const width = 480;
  const pad = { top: 16, right: 14, bottom: 32, left: 40 };
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;
  const baselineY = pad.top + ch;

  const points = currentData && currentData.length > 0 ? currentData : [];
  const prevPoints = previousData && previousData.length > 0 ? previousData : [];

  if (isLoading) {
    return (
      <div className="metric-chart-card">
        <div className="chart-header">
          <h3 className="chart-title">{title}</h3>
          {showCompare && (
            <div className="chart-legend-item">
              <span className="legend-dash-prev" />
              <span className="legend-label-prev">Previous</span>
            </div>
          )}
        </div>
        <div className="chart-svg-wrap">
          <div className="chart-loading-indicator">
            <Icon name="loader" size={20} spin />
            <span>Loading metrics…</span>
          </div>
        </div>
      </div>
    );
  }

  if (points.length === 0) {
    return (
      <div className="metric-chart-card">
        <div className="chart-header">
          <h3 className="chart-title">{title}</h3>
          {showCompare && (
            <div className="chart-legend-item">
              <span className="legend-dash-prev" />
              <span className="legend-label-prev">Previous</span>
            </div>
          )}
        </div>
        <div className="chart-empty">
          <div className="empty-content">
            <Icon name="alert-circle" size={32} className="empty-icon" />
            <p>{emptyMessage || "No metric data available"}</p>
            {actionHint}
          </div>
        </div>
      </div>
    );
  }

  const allPoints = [...points, ...prevPoints];
  const tMin = Math.min(...allPoints.map((p) => p.t));
  let tMax = Math.max(...allPoints.map((p) => p.t));
  if (tMax === tMin) tMax = tMin + 1;

  const x = (t) => pad.left + ((t - tMin) / (tMax - tMin)) * cw;
  const y = (v) => pad.top + ((100 - Math.max(0, Math.min(100, v))) / 100) * ch;

  const fmtTime = (t) => {
    if (t > 1e11) {
      const d = new Date(t);
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");
      return `${hours}:${minutes}`;
    }
    return `#${Math.round(t) + 1}`;
  };

  const tickCount = 10;
  const xTicks = Array.from({ length: tickCount }, (_, i) =>
    tMin + ((tMax - tMin) * i) / (tickCount - 1)
  );

  const yTicks = [0, 25, 50, 75, 100];

  const splineLinePath = buildMonotoneSplinePath(points, x, y);
  const splineAreaPath = buildMonotoneAreaPath(points, x, y, baselineY);
  const prevLinePath = showCompare && prevPoints.length > 0 ? buildMonotoneSplinePath(prevPoints, x, y) : "";

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(pad.left, Math.min(pad.left + cw, mouseX));
    const targetT = tMin + ((clampedX - pad.left) / cw) * (tMax - tMin);

    let closestIdx = 0;
    let minDiff = Infinity;
    points.forEach((p, idx) => {
      const diff = Math.abs(p.t - targetT);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });
    setHoverIdx(closestIdx);
  };

  const handleMouseLeave = () => setHoverIdx(null);
  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;

  const latestValue = points.length > 0 ? points[points.length - 1].v : null;
  const minValue = points.length > 0 ? Math.min(...points.map(p => p.v)) : null;
  const maxValue = points.length > 0 ? Math.max(...points.map(p => p.v)) : null;
  const avgValue = points.length > 0 ? points.reduce((a, b) => a + b.v, 0) / points.length : null;

  return (
    <div className="metric-chart-card">
      <div className="chart-header">
        <h3 className="chart-title">{title}</h3>
        <div className="chart-stats">
          <div className="stat-item">
            <span className="stat-label">Current</span>
            <span className="stat-value">{latestValue !== null ? latestValue.toFixed(1) : "—"}%</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Min</span>
            <span className="stat-value">{minValue !== null ? minValue.toFixed(1) : "—"}%</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Max</span>
            <span className="stat-value">{maxValue !== null ? maxValue.toFixed(1) : "—"}%</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Avg</span>
            <span className="stat-value">{avgValue !== null ? avgValue.toFixed(1) : "—"}%</span>
          </div>
        </div>
        {showCompare && (
          <div className="chart-legend-item">
            <span className="legend-dash-prev" />
            <span className="legend-label-prev">Previous</span>
          </div>
        )}
      </div>

      <div className="chart-svg-wrap">
        <svg
          className="chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          role="img"
          aria-label={`${title} metric chart`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.32" />
              <stop offset="60%" stopColor={color} stopOpacity="0.10" />
              <stop offset="100%" stopColor={color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => (
            <g key={`y-${tick}`}>
              <line
                x1={pad.left}
                y1={y(tick)}
                x2={width - pad.right}
                y2={y(tick)}
                className="chart-grid-line-h"
              />
              <text
                x={pad.left - 8}
                y={y(tick) + 3.5}
                textAnchor="end"
                className="chart-axis-label-y"
              >
                {tick}%
              </text>
            </g>
          ))}

          {xTicks.map((t, i) => (
            <g key={`x-${i}`}>
              <line
                x1={x(t)}
                y1={pad.top}
                x2={x(t)}
                y2={baselineY}
                className="chart-grid-line-v"
              />
              <text
                x={x(t)}
                y={height - 10}
                textAnchor="middle"
                className="chart-axis-label-x"
              >
                {fmtTime(t)}
              </text>
            </g>
          ))}

          {showCompare && prevLinePath && (
            <path
              d={prevLinePath}
              fill="none"
              stroke={color}
              strokeWidth="1.8"
              strokeDasharray="4 4"
              strokeOpacity="0.6"
              strokeLinecap="round"
            />
          )}

          {splineAreaPath && (
            <path d={splineAreaPath} fill={`url(#${gradId})`} className="chart-area-path" />
          )}

          {splineLinePath && (
            <path
              d={splineLinePath}
              fill="none"
              stroke={color}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="chart-line-path"
            />
          )}

          {activePoint && (
            <g className="chart-hover-group">
              <line
                x1={x(activePoint.t)}
                y1={pad.top}
                x2={x(activePoint.t)}
                y2={baselineY}
                stroke="rgba(255, 255, 255, 0.4)"
                strokeDasharray="2 3"
                strokeWidth="1.2"
              />
              <circle
                cx={x(activePoint.t)}
                cy={y(activePoint.v)}
                r="6.5"
                fill={color}
                fillOpacity="0.25"
              />
              <circle
                cx={x(activePoint.t)}
                cy={y(activePoint.v)}
                r="3.5"
                fill="#0b0e14"
                stroke={color}
                strokeWidth="2.2"
              />
            </g>
          )}
        </svg>

        {activePoint && (
          <div
            className="chart-tooltip"
            style={{
              left: `${Math.max(12, Math.min(88, (x(activePoint.t) / width) * 100))}%`,
              top: `${Math.max(12, Math.min(70, (y(activePoint.v) / height) * 100))}%`,
            }}
          >
            <div className="chart-tooltip-time">{fmtTime(activePoint.t)}</div>
            <div className="chart-tooltip-val">
              <span className="chart-tooltip-dot" style={{ background: color }} />
              <strong>{activePoint.v.toFixed(1)}%</strong>
            </div>
          </div>
        )}
      </div>

      {showControls && (
        <div className="chart-controls">
          <div className="control-group">
            <label htmlFor={`time-range-${metricKey}`} className="control-label">Time Range</label>
            <select
              id={`time-range-${metricKey}`}
              value={timeRange}
              onChange={(e) => onTimeRangeChange?.(e.target.value)}
              className="control-select"
              aria-label="Time range"
            >
              {DEFAULT_TIME_RANGES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="control-group checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={showCompare}
                onChange={(e) => onCompareToggle?.(e.target.checked)}
                aria-label="Enable comparison with previous period"
              />
              <span className="checkmark" aria-hidden="true" />
              Compare
            </label>
          </div>
        </div>
      )}
    </div>
  );
}