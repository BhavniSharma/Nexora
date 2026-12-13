import { useEffect, useState, useCallback, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import Icon from "./components/common/Icon";
import PlatformFooter from "./components/common/PlatformFooter";
import ErrorBoundary from "./components/common/ErrorBoundary";
import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import StatGrid from "./components/dashboard/StatGrid";
import TriGrid from "./components/dashboard/TriGrid";
import ServerMetricsDashboard from "./components/charts/ServerMetricsDashboard";
import ActiveIncidentsPanel from "./components/incidents/ActiveIncidentsPanel";
import IncidentHistoryPanel from "./components/incidents/IncidentHistoryPanel";
import TimelinePanel from "./components/incidents/TimelinePanel";

import {
  getMetrics,
  getIncidents,
  getIncidentHistory,
  getTimeline,
  getRemediationAudit,
  getProcessEvidence,
  getInstances,
  postRecommendRemediation,
  postResolveIncident,
} from "./services/api";

import InfrastructurePage from "./pages/InfrastructurePage";
import IncidentsPage from "./pages/IncidentsPage";
import TimelinePage from "./pages/TimelinePage";
import HistoryPage from "./pages/HistoryPage";
import AlertsPage from "./pages/AlertsPage";
import ReportsPage from "./pages/ReportsPage";
import IntegrationsPage from "./pages/IntegrationsPage";
import SettingsPage from "./pages/SettingsPage";

const METRIC_MAX_AGE_SECONDS = 180;

const METRIC_CARDS = [
  {
    key: "CPUUtilization",
    title: "CPU Utilization",
    label: "CPU Utilization",
    description: "EC2 Instance",
    icon: "cpu",
    color: "#38bdf8",
  },
  {
    key: "MemoryUtilization",
    title: "Memory Utilization",
    label: "Memory Utilization",
    description: "EC2 Instance",
    icon: "box",
    color: "#22c55e",
  },
  {
    key: "DiskUtilization",
    title: "Disk Utilization",
    label: "Disk Utilization",
    description: "Root Volume",
    icon: "disk",
    color: "#eab308",
  },
];

const TIME_RANGES = [
  { value: "15m", label: "Last 15 minutes" },
  { value: "30m", label: "Last 30 minutes" },
  { value: "1h", label: "Last 1 hour" },
  { value: "6h", label: "Last 6 hours" },
  { value: "12h", label: "Last 12 hours" },
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
];

export default function App() {
  const [metrics, setMetrics] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [history, setHistory] = useState([]);

  const [timelineHistory, setTimelineHistory] = useState({});
  const [timelineLoading, setTimelineLoading] = useState({});
  const [timelineErrors, setTimelineErrors] = useState({});

  const [recommendations, setRecommendations] = useState({});
  const [auditHistory, setAuditHistory] = useState({});
  const [evidenceHistory, setEvidenceHistory] = useState({});
  const [evidenceLoading, setEvidenceLoading] = useState({});
  const [evidenceErrors, setEvidenceErrors] = useState({});
  const [loading, setLoading] = useState({});
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [lastSuccessfulFetch, setLastSuccessfulFetch] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const [instances, setInstances] = useState([]);
  const [instanceId, setInstanceId] = useState("ALL");

  const [currentTab, setCurrentTab] = useState("metrics");
  const [now, setNow] = useState(new Date());
  const [timeRange, setTimeRange] = useState("1h");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState("us-east-1");
  const [awsConnected, setAwsConnected] = useState(true);

  const abortControllerRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const fetchData = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const [metricsData, incidentsData, historyData] = await Promise.all([
        getMetrics(instanceId, timeRange, compareEnabled),
        getIncidents(instanceId),
        getIncidentHistory(instanceId),
      ]);

      if (abortControllerRef.current.signal.aborted) return;

      setMetrics(metricsData.metrics);
      setIncidents(incidentsData.incidents);
      setHistory(historyData.incidents);
      setLastSuccessfulFetch(new Date());
      setError("");
      setAwsConnected(true);
    } catch {
      if (abortControllerRef.current.signal.aborted) return;
      setError("Unable to connect to Nexora backend. Check the API server and network connection.");
      setAwsConnected(false);
    }
  }, [instanceId, timeRange, compareEnabled]);

  const fetchInstances = useCallback(async () => {
    try {
      const data = await getInstances();
      setInstances(data.instances || []);
    } catch {
      setInstances([]);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    fetchData();
    fetchInstances();
    setRefreshing(false);
  }, [fetchData, fetchInstances]);

  const handleRegionChange = useCallback((region) => {
    setSelectedRegion(region);
  }, []);

  const handleSearch = useCallback(() => {}, []);

  const fetchTimeline = useCallback(async (incidentId) => {
    setTimelineLoading((prev) => ({ ...prev, [incidentId]: true }));
    setTimelineErrors((prev) => ({ ...prev, [incidentId]: "" }));

    try {
      const data = await getTimeline(incidentId);
      const events = Array.isArray(data)
        ? data
        : data.timeline || data.events || [];
      setTimelineHistory((prev) => ({ ...prev, [incidentId]: events }));
    } catch (err) {
      setTimelineErrors((prev) => ({
        ...prev,
        [incidentId]: err.message || "Could not load incident timeline.",
      }));
    } finally {
      setTimelineLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, []);

  const fetchAudit = useCallback(async (incidentId) => {
    try {
      const data = await getRemediationAudit(incidentId);
      setAuditHistory((prev) => ({
        ...prev,
        [incidentId]: data.audit_history,
      }));
      setActionError("");
    } catch {
      setActionError(`Could not load audit history for incident #${incidentId}.`);
    }
  }, []);

  const fetchEvidence = useCallback(async (incidentId) => {
    setEvidenceLoading((prev) => ({ ...prev, [incidentId]: true }));
    setEvidenceErrors((prev) => ({ ...prev, [incidentId]: "" }));

    try {
      const data = await getProcessEvidence(incidentId);
      setEvidenceHistory((prev) => ({ ...prev, [incidentId]: data }));
    } catch (err) {
      setEvidenceErrors((prev) => ({
        ...prev,
        [incidentId]: err.message || "Could not load process evidence.",
      }));
    } finally {
      setEvidenceLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, []);

  const requestRemediation = useCallback(async (incidentId) => {
    setLoading((prev) => ({ ...prev, [incidentId]: true }));
    setActionError("");

    try {
      const data = await postRecommendRemediation(incidentId);
      setRecommendations((prev) => ({
        ...prev,
        [incidentId]: data.recommendation,
      }));
      await fetchAudit(incidentId);
      await fetchTimeline(incidentId);
    } catch (err) {
      setActionError(err.message || "Unable to create recommendation.");
    } finally {
      setLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, [fetchAudit, fetchTimeline]);

  const resolveIncident = useCallback(async (incidentId) => {
    setLoading((prev) => ({ ...prev, [incidentId]: true }));
    setActionError("");
    try {
      await postResolveIncident(incidentId);
      await fetchData();
      await fetchTimeline(incidentId);
    } catch (err) {
      setActionError(err.message || "Unable to resolve incident.");
    } finally {
      setLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, [fetchData, fetchTimeline]);

  useEffect(() => {
    fetchInstances();
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData, fetchInstances]);

  useEffect(() => {
    history.forEach((incident) => {
      const incidentId = incident.id;
      const alreadyLoaded = Object.prototype.hasOwnProperty.call(
        timelineHistory,
        incidentId
      );
      if (!alreadyLoaded && !timelineLoading[incidentId]) {
        fetchTimeline(incidentId);
      }
    });
  }, [history, timelineHistory, timelineLoading, fetchTimeline]);

  const isMulti = instanceId === "ALL";
  const singleMetrics = isMulti ? null : metrics;

  const latestPoint = (metric) => {
    const points = singleMetrics?.[metric];
    if (!points?.length) return null;
    return points[points.length - 1];
  };

  const latestValue = (metric) => {
    const point = latestPoint(metric);
    return point && point.value !== null && point.value !== undefined ? point.value.toFixed(1) : "—";
  };

  const metricFreshness = (metric) => {
    const point = latestPoint(metric);
    if (!point?.timestamp) return { label: "UNAVAILABLE", className: "no-data" };
    if (point.value === null || point.value === undefined) return { label: "UNAVAILABLE", className: "no-data" };
    const timestamp = new Date(point.timestamp).getTime();
    const ageSeconds = (Date.now() - timestamp) / 1000;
    if (!Number.isFinite(timestamp) || ageSeconds < 0) {
      return { label: "UNAVAILABLE", className: "no-data" };
    }
    if (ageSeconds > METRIC_MAX_AGE_SECONDS) {
      return { label: "STALE", className: "stale" };
    }
    return { label: "LIVE", className: "live" };
  };

  const healthSummary = METRIC_CARDS.map((m) => ({
    metric: m.key,
    ...metricFreshness(m.key),
  }));

  const metricsWithData = healthSummary.filter((i) => i.className !== "no-data");
  const freshMetricCount = metricsWithData.filter((i) => i.className === "live").length;
  const hasMetricData = metricsWithData.some((i) => i.className === "live");
  const allMetricsFresh = metricsWithData.length > 0 && freshMetricCount === metricsWithData.length;
  const hasActiveIncidents = incidents.length > 0;

  let systemStatus = "Awaiting Telemetry";
  let systemStatusClass = "unknown";
  if (hasActiveIncidents) {
    systemStatus = `${incidents.length} Active Incident${incidents.length === 1 ? "" : "s"}`;
    systemStatusClass = "critical";
  } else if (isMulti && instances.length > 0) {
    const critical = instances.some((i) => i.status === "critical");
    const warning = instances.some((i) => i.status === "warning");
    const healthy = instances.some((i) => i.status === "healthy");
    if (critical) {
      systemStatus = "Critical Instances Detected";
      systemStatusClass = "critical";
    } else if (warning) {
      systemStatus = "Instances Degraded";
      systemStatusClass = "warning";
    } else if (healthy) {
      systemStatus = "All Instances Healthy";
      systemStatusClass = "healthy";
    }
  } else if (allMetricsFresh) {
    systemStatus = "Monitoring Active";
    systemStatusClass = "healthy";
  } else if (hasMetricData) {
    systemStatus = "Metrics Partially Available";
    systemStatusClass = "warning";
  } else if (metricsWithData.length === 0 && !error) {
    systemStatus = "No Metric Data Available";
    systemStatusClass = "unknown";
  } else if (error) {
    systemStatus = "Backend Unavailable";
    systemStatusClass = "critical";
  }

  if (hasMetricData && !hasActiveIncidents && systemStatusClass === "unknown") {
    systemStatus = "Monitoring Coverage Limited";
    systemStatusClass = "warning";
  }

  const derivedTelemetryStatus = (() => {
    if (hasActiveIncidents) return "Collection Active";
    if (error) return "Collection Failed";
    if (metricsWithData.length === 0) return "No Metric Data";
    if (allMetricsFresh) return "Healthy";
    if (hasMetricData) return "Collecting Data";
    return "No Metric Data";
  })();

  const runningInstances = instances.filter((i) => i.state === "running").length;
  const stoppedInstances = instances.filter((i) => i.state === "stopped").length;
  const totalInstances = instances.length;

  const statCards = [
    {
      id: "total-instances",
      icon: "box",
      label: "Total Instances",
      value: totalInstances || "—",
      foot: "Discovered across all regions",
      status: totalInstances > 0 ? "healthy" : "unknown",
    },
    {
      id: "running-instances",
      icon: "activity",
      label: "Running Instances",
      value: runningInstances || "—",
      foot: "Currently in running state",
      status: runningInstances > 0 ? "healthy" : "warning",
    },
    {
      id: "stopped-instances",
      icon: "cpu",
      label: "Stopped Instances",
      value: stoppedInstances || "—",
      foot: "Not currently monitored",
      status: stoppedInstances === 0 ? "healthy" : "warning",
    },
    {
      id: "monitoring-coverage",
      icon: "monitor",
      label: "Monitoring Coverage",
      value: `${metricsWithData.length > 0 ? "Partial" : "None"}`,
      foot: `${freshMetricCount} of ${healthSummary.length} metrics live`,
      status: allMetricsFresh ? "healthy" : metricsWithData.length > 0 ? "warning" : "critical",
    },
    {
      id: "active-incidents",
      icon: "bell",
      label: "Active Incidents",
      value: incidents.length,
      foot: hasActiveIncidents ? "Requires attention" : "No open incidents",
      status: hasActiveIncidents ? "critical" : "healthy",
    },
    {
      id: "critical-incidents",
      icon: "alert-triangle",
      label: "Critical Incidents",
      value: incidents.filter((i) => i.severity === "critical").length,
      foot: "Severity: critical",
      status: incidents.some((i) => i.severity === "critical") ? "critical" : "healthy",
    },
    {
      id: "aws-connection",
      icon: "cloud",
      label: "AWS Connection",
      value: awsConnected ? "Connected" : "Disconnected",
      foot: "Authentication status",
      status: awsConnected ? "healthy" : "critical",
    },
    {
      id: "telemetry-health",
      icon: "activity",
      label: "Telemetry Health",
      value: derivedTelemetryStatus,
      foot: "Metric collection status",
      status: derivedTelemetryStatus === "Healthy" ? "healthy" : derivedTelemetryStatus === "Collecting Data" ? "warning" : "critical",
    },
  ];

  const dateLabel = `${now.toLocaleDateString("en-US", { weekday: "short" })}, ${now.getDate()} ${now.toLocaleDateString("en-US", { month: "short" })} ${now.getFullYear()}`;
  const timeLabel = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const lastSyncLabel = lastSuccessfulFetch
    ? lastSuccessfulFetch.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "—";

  const recentIncidents = history.slice(0, 3);

  const dashboardContent = (
    <>
      <section className="dashboard-header" aria-labelledby="overview-heading">
        <div className="header-content">
          <div>
            <h1 id="overview-heading">Infrastructure Overview</h1>
            <p className="header-subtitle">Monitor infrastructure health, detect anomalies and resolve cloud incidents in real time.</p>
          </div>
          <div className="header-meta">
            <div className="date-time">
              <span>{dateLabel}</span>
              <strong>{timeLabel}</strong>
            </div>
            <div className="sync-indicator" title="Last successful data synchronization">
              <Icon name="refresh-cw" size={16} />
              <span>Last sync: {lastSyncLabel}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="resource-filters" aria-labelledby="filters-heading">
        <h2 id="filters-heading" className="sr-only">Resource Filters</h2>
        <div className="filters-row">
          <div className="filter-group">
            <label htmlFor="instance-select" className="filter-label">Select Instance</label>
            <div className="select-wrapper">
              <select
                id="instance-select"
                value={instanceId}
                onChange={(event) => setInstanceId(event.target.value)}
                aria-label="Choose instance"
                disabled={instances.length === 0}
              >
                <option value="ALL">All Instances ({totalInstances})</option>
                {instances.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name || inst.id} — {inst.region} ({inst.instance_type}) [{inst.state}]
                  </option>
                ))}
              </select>
              <Icon name="chevron-down" size={16} className="select-arrow" aria-hidden="true" />
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="region-select" className="filter-label">AWS Region</label>
            <div className="select-wrapper">
              <select
                id="region-select"
                value={selectedRegion}
                onChange={(event) => handleRegionChange(event.target.value)}
                aria-label="Choose AWS region"
              >
                <option value="us-east-1">US East (N. Virginia)</option>
                <option value="us-west-2">US West (Oregon)</option>
                <option value="eu-west-1">EU (Ireland)</option>
                <option value="ap-south-1">Asia Pacific (Mumbai)</option>
                <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
              </select>
              <Icon name="chevron-down" size={16} className="select-arrow" aria-hidden="true" />
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="state-filter" className="filter-label">Instance State</label>
            <div className="select-wrapper">
              <select
                id="state-filter"
                aria-label="Filter by instance state"
                defaultValue="all"
              >
                <option value="all">All States</option>
                <option value="running">Running</option>
                <option value="stopped">Stopped</option>
                <option value="terminated">Terminated</option>
              </select>
              <Icon name="chevron-down" size={16} className="select-arrow" aria-hidden="true" />
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="time-range" className="filter-label">Time Range</label>
            <div className="select-wrapper">
              <select
                id="time-range"
                value={timeRange}
                onChange={(event) => setTimeRange(event.target.value)}
                aria-label="Choose time range"
              >
                {TIME_RANGES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
              <Icon name="chevron-down" size={16} className="select-arrow" aria-hidden="true" />
            </div>
          </div>

          <div className="filter-group checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={compareEnabled}
                onChange={(e) => setCompareEnabled(e.target.checked)}
                aria-label="Enable comparison with previous period"
              />
              <span className="checkmark" aria-hidden="true" />
              Compare
            </label>
          </div>

          <div className="filter-group">
            <button
              type="button"
              className="refresh-btn-primary"
              onClick={handleRefresh}
              disabled={refreshing}
              aria-label="Refresh data and trigger discovery"
            >
              <Icon name={refreshing ? "loader" : "refresh-cw"} size={18} spin={refreshing} />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
          </div>
        </div>
      </section>

      <ServerMetricsDashboard
        activeIncidentCount={incidents.length}
        activeTab={currentTab}
        onTabChange={(tabKey) => setCurrentTab(tabKey)}
        instanceId={instanceId}
        timeRange={timeRange}
        compareEnabled={compareEnabled}
      />

      <StatGrid cards={statCards} />

      <TriGrid
        recentIncidents={recentIncidents}
        metricCards={METRIC_CARDS}
        metricFreshness={metricFreshness}
        latestValue={latestValue}
        freshMetricCount={freshMetricCount}
        healthSummaryLength={healthSummary.length}
        incidents={incidents}
        recommendations={recommendations}
        loading={loading}
        onRequestRemediation={requestRemediation}
      />

      <section className="operations-grid">
        <ActiveIncidentsPanel
          incidents={incidents}
          recommendations={recommendations}
          auditHistory={auditHistory}
          loading={loading}
          onRequestRemediation={requestRemediation}
          onResolveIncident={resolveIncident}
        />

        <IncidentHistoryPanel
          history={history}
          auditHistory={auditHistory}
          evidenceHistory={evidenceHistory}
          evidenceLoading={evidenceLoading}
          evidenceErrors={evidenceErrors}
          onFetchAudit={fetchAudit}
          onFetchEvidence={fetchEvidence}
        />
      </section>

      <TimelinePanel
        history={history}
        timelineHistory={timelineHistory}
        timelineLoading={timelineLoading}
        timelineErrors={timelineErrors}
        onFetchTimeline={fetchTimeline}
      />
    </>
  );

  return (
    <BrowserRouter>
      <div className="nexora-app" id="top">
        <Sidebar incidentCount={incidents.length} isConnected={awsConnected} />

        <main className="main-content">
          <ErrorBoundary>
            <Topbar
              systemStatus={systemStatus}
              systemStatusClass={systemStatusClass}
              incidentCount={incidents.length}
              onSearch={handleSearch}
              onRegionChange={handleRegionChange}
              onRefresh={handleRefresh}
              selectedRegion={selectedRegion}
              awsConnected={awsConnected}
              telemetryStatus={derivedTelemetryStatus}
              lastSyncTime={lastSyncLabel}
              timezone="UTC"
            />

            {error && <div className="error global-error" role="alert">{error}</div>}
            {actionError && <div className="error global-error" role="alert">{actionError}</div>}

            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={dashboardContent} />
              <Route path="/infrastructure" element={<InfrastructurePage />} />
              <Route path="/incidents" element={<IncidentsPage />} />
              <Route path="/timeline" element={<TimelinePage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/integrations" element={<IntegrationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>

            <PlatformFooter />
          </ErrorBoundary>
        </main>
      </div>
    </BrowserRouter>
  );
}