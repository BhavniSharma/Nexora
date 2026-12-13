import { useState, useEffect, useId } from "react";
import { getMetrics } from "../../services/api";
import Icon from "../common/Icon";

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

const TIME_RANGES = [
  { value: "15m", label: "Last 15 minutes" },
  { value: "30m", label: "Last 30 minutes" },
  { value: "1h", label: "Last 1 hour" },
  { value: "6h", label: "Last 6 hours" },
  { value: "12h", label: "Last 12 hours" },
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
];

function SplineAreaChartCard({
  title,
  currentData = [],
  previousData = [],
  color = "#38bdf8",
  gradientId,
  showCompare = false,
  isLoading = false,
  metricKey,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const uid = useId().replace(/:/g, "_");
  const gradId = gradientId || `grad_${uid}`;

  const width = 480;
  const height = 210;
  const pad = { top: 16, right: 14, bottom: 32, left: 40 };
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;
  const baselineY = pad.top + ch;

  const points = currentData && currentData.length > 0 ? currentData : [];
  const prevPoints = previousData && previousData.length > 0 ? previousData : [];

  if (isLoading) {
    return (
      <div className="server-graph-card">
        <div className="server-graph-header">
          <h3 className="graph-title">{title}</h3>
          {showCompare && (
            <div className="graph-legend-item">
              <span className="legend-dash-prev" />
              <span className="legend-label-prev">Previous</span>
            </div>
          )}
        </div>
        <div className="server-graph-svg-wrap">
          <div className="server-loading-indicator">
            <Icon name="loader" size={20} spin />
            <span>Loading metrics…</span>
          </div>
        </div>
      </div>
    );
  }

  if (points.length === 0) {
    let emptyMessage = "No metric data available";
    let actionHint = null;

    if (metricKey === "MemoryUtilization" || metricKey === "DiskUtilization") {
      emptyMessage = "CloudWatch Agent not configured";
      actionHint = (
        <div className="empty-action">
          <p>Memory and Disk metrics require the CloudWatch Agent installed on EC2 instances.</p>
          <button className="btn-secondary" onClick={() => window.open("https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/Install-CloudWatch-Agent.html", "_blank", "noopener,noreferrer")}>
            <Icon name="external-link" size={14} />
            View Setup Guide
          </button>
        </div>
      );
    } else if (metricKey === "CPUUtilization") {
      emptyMessage = "No CPU metric data available";
      actionHint = (
        <div className="empty-action">
          <p>Ensure the selected instance has detailed monitoring enabled and is in a running state.</p>
          <button className="btn-secondary" onClick={() => window.open("https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-cloudwatch-new.html", "_blank", "noopener,noreferrer")}>
            <Icon name="external-link" size={14} />
            View AWS Docs
          </button>
        </div>
      );
    }

    return (
      <div className="server-graph-card">
        <div className="server-graph-header">
          <h3 className="graph-title">{title}</h3>
          {showCompare && (
            <div className="graph-legend-item">
              <span className="legend-dash-prev" />
              <span className="legend-label-prev">Previous</span>
            </div>
          )}
        </div>
        <div className="server-graph-empty">
          <div className="empty-content">
            <Icon name="alert-circle" size={32} className="empty-icon" />
            <p>{emptyMessage}</p>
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
    <div className="server-graph-card">
      <div className="server-graph-header">
        <h3 className="graph-title">{title}</h3>
        <div className="graph-stats">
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
          <div className="graph-legend-item">
            <span className="legend-dash-prev" />
            <span className="legend-label-prev">Previous</span>
          </div>
        )}
      </div>

      <div className="server-graph-svg-wrap">
        <svg
          className="server-graph-svg"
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
                className="sg-grid-line-h"
              />
              <text
                x={pad.left - 8}
                y={y(tick) + 3.5}
                textAnchor="end"
                className="sg-axis-label-y"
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
                className="sg-grid-line-v"
              />
              <text
                x={x(t)}
                y={height - 10}
                textAnchor="middle"
                className="sg-axis-label-x"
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
            <path d={splineAreaPath} fill={`url(#${gradId})`} className="sg-area-path" />
          )}

          {splineLinePath && (
            <path
              d={splineLinePath}
              fill="none"
              stroke={color}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="sg-line-path"
            />
          )}

          {activePoint && (
            <g className="sg-hover-group">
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
            className="sg-tooltip"
            style={{
              left: `${Math.max(12, Math.min(88, (x(activePoint.t) / width) * 100))}%`,
              top: `${Math.max(12, Math.min(70, (y(activePoint.v) / height) * 100))}%`,
            }}
          >
            <div className="sg-tooltip-time">{fmtTime(activePoint.t)}</div>
            <div className="sg-tooltip-val">
              <span className="sg-tooltip-dot" style={{ background: color }} />
              <strong>{activePoint.v.toFixed(1)}%</strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function aggregateMultiInstanceMetrics(metrics) {
  if (!metrics) return { CPUUtilization: [], MemoryUtilization: [], DiskUtilization: [] };
  
  const instanceIds = Object.keys(metrics);
  if (instanceIds.length === 0) return { CPUUtilization: [], MemoryUtilization: [], DiskUtilization: [] };
  
  const metricKeys = ["CPUUtilization", "MemoryUtilization", "DiskUtilization"];
  const result = {};
  
  metricKeys.forEach((key) => {
    const allPoints = [];
    instanceIds.forEach((instId) => {
      const points = metrics[instId]?.[key] || [];
      points.forEach((p) => {
        const timestamp = p.timestamp || p.t;
        let t;
        if (typeof timestamp === 'string') {
          t = new Date(timestamp).getTime();
        } else if (typeof timestamp === 'number' && timestamp > 1e11) {
          t = timestamp;
        } else if (typeof timestamp === 'number') {
          t = timestamp * 1000;
        } else {
          t = Date.now();
        }
        allPoints.push({ 
          t, 
          v: Number(p.value), 
          instId 
        });
      });
    });
    
    if (allPoints.length === 0) {
      result[key] = [];
      return;
    }
    
    allPoints.sort((a, b) => a.t - b.t);
    
    const grouped = {};
    allPoints.forEach((p) => {
      const timeKey = Math.round(p.t / 60000) * 60000;
      if (!grouped[timeKey]) grouped[timeKey] = [];
      grouped[timeKey].push(p.v);
    });
    
    result[key] = Object.entries(grouped)
      .map(([t, values]) => ({ t: Number(t), v: values.reduce((a, b) => a + b, 0) / values.length }))
      .sort((a, b) => a.t - b.t);
  });
  
  return result;
}

function pointsToSeries(points) {
  return (points || []).map((p) => {
    const timestamp = p.timestamp || p.t;
    let t;
    if (typeof timestamp === 'string') {
      t = new Date(timestamp).getTime();
    } else if (typeof timestamp === 'number' && timestamp > 1e11) {
      t = timestamp;
    } else if (typeof timestamp === 'number') {
      t = timestamp * 1000;
    } else {
      t = Date.now();
    }
    return {
      t,
      v: Number(p.value),
    };
  });
}

function normalizeMetrics(metrics, instanceId) {
  if (instanceId === "ALL") {
    return aggregateMultiInstanceMetrics(metrics);
  }
  return {
    CPUUtilization: pointsToSeries(metrics.CPUUtilization),
    MemoryUtilization: pointsToSeries(metrics.MemoryUtilization),
    DiskUtilization: pointsToSeries(metrics.DiskUtilization),
  };
}

export default function ServerMetricsDashboard({
  activeIncidentCount = 0,
  activeTab = "metrics",
  onTabChange,
  instanceId = "ALL",
  timeRange = "1h",
  compareEnabled = false,
}) {
  const [currentTab, setCurrentTab] = useState(activeTab);
  const [loading, setLoading] = useState(true);
  const [currentMetrics, setCurrentMetrics] = useState({});
  const [previousMetrics, setPreviousMetrics] = useState({});

  const handleTabClick = (tabKey) => {
    setCurrentTab(tabKey);
    if (onTabChange) onTabChange(tabKey);
  };

  useEffect(() => {
    let cancelled = false;
    const loadMetrics = async () => {
      setLoading(true);
      try {
        const currentData = await getMetrics(instanceId, timeRange, false);
        if (cancelled) return;
        setCurrentMetrics(currentData.metrics || {});

        if (compareEnabled) {
          const previousData = await getMetrics(instanceId, timeRange, true);
          if (cancelled) return;
          setPreviousMetrics(previousData.metrics?.previous || previousData.metrics || {});
        } else {
          setPreviousMetrics({});
        }
      } catch (err) {
        console.error("Failed to fetch metrics:", err);
        if (!cancelled) {
          setCurrentMetrics({});
          setPreviousMetrics({});
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadMetrics();
    return () => { cancelled = true; };
  }, [instanceId, timeRange, compareEnabled]);

  const tabs = [
    { key: "metrics", label: "Metrics", icon: "activity" },
    { key: "processes", label: "Processes", icon: "layers", disabled: true },
    { key: "disk", label: "Disk", icon: "disk", disabled: true },
    { key: "integrations", label: "Integrations", icon: "puzzle", disabled: true },
    { key: "network", label: "Network", icon: "network", disabled: true },
    { key: "logs", label: "Logs", icon: "file", disabled: true },
    {
      key: "alerts",
      label: "Alerts",
      icon: "bell",
      badge: activeIncidentCount > 0 ? activeIncidentCount : null,
      disabled: true,
    },
  ];

  const METRIC_KEYS = [
    { key: "CPUUtilization", label: "CPU Utilization", color: "#38bdf8", gradientId: "gradCpuSpline" },
    { key: "MemoryUtilization", label: "Memory Utilization", color: "#22c55e", gradientId: "gradRamSpline" },
    { key: "DiskUtilization", label: "Disk Utilization", color: "#eab308", gradientId: "gradDiskSpline" },
  ];

  const normalizedCurrent = normalizeMetrics(currentMetrics, instanceId);
  const normalizedPrevious = normalizeMetrics(previousMetrics, instanceId);

  return (
    <section className="server-metrics-container" id="server-metrics">
      <nav className="server-tabs-bar" aria-label="Server telemetry tabs">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              className={`server-tab-btn ${isActive ? "active" : ""} ${tab.disabled ? "disabled" : ""}`}
              onClick={() => !tab.disabled && handleTabClick(tab.key)}
              disabled={tab.disabled}
              aria-disabled={tab.disabled}
              title={tab.disabled ? "Coming soon - requires agent integration" : ""}
            >
              <Icon name={tab.icon} size={16} />
              <span>{tab.label}</span>
              {tab.badge !== null && tab.badge !== undefined && (
                <span className="server-tab-badge">{tab.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="server-metrics-header-row">
        <div className="server-metrics-title">
          <Icon name="monitor" size={17} />
          <span>SERVER METRICS</span>
        </div>

        <div className="server-metrics-controls">
          <button
            type="button"
            className={`server-ctrl-btn ${compareEnabled ? "active" : ""}`}
            onClick={() => {}}
            disabled
            title="Comparison controlled from dashboard filters"
          >
            <Icon name="compare" size={15} />
            <span>Compare</span>
          </button>

          <div className="server-time-dropdown">
            <Icon name="clock" size={15} />
            <select
              value={timeRange}
              onChange={() => {}}
              disabled
              aria-label="Timeframe (controlled from dashboard)"
            >
              {TIME_RANGES.map((r) => (
                <option key={r.value} value={r.value} selected={r.value === timeRange}>
                  {r.label}
                </option>
              ))}
            </select>
            <Icon name="down" size={13} />
          </div>
        </div>
      </div>

      <div className="server-graphs-grid">
        {METRIC_KEYS.map((m) => {
          const curPoints = normalizedCurrent[m.key];
          const prevPoints = normalizedPrevious[m.key];
          return (
            <SplineAreaChartCard
              key={m.key}
              title={m.label}
              currentData={curPoints}
              previousData={prevPoints}
              color={m.color}
              gradientId={m.gradientId}
              showCompare={compareEnabled}
              isLoading={loading}
              metricKey={m.key}
            />
          );
        })}
      </div>
    </section>
  );
}