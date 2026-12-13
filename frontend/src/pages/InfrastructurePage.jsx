/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import PageHeader from "../components/common/PageHeader";
import FilterToolbar from "../components/common/FilterToolbar";
import SummaryCard from "../components/common/SummaryCard";
import MetricCard from "../components/common/MetricCard";
import MetricChart from "../components/common/MetricChart";
import EmptyState from "../components/common/EmptyState";
import LoadingState from "../components/common/LoadingState";
import DataFreshnessIndicator from "../components/common/DataFreshnessIndicator";
import Icon from "../components/common/Icon";
import { getMetrics, getInstances, triggerDiscovery } from "../services/api";

const METRIC_KEYS = [
  { key: "CPUUtilization", label: "CPU Utilization", color: "#38bdf8", icon: "cpu" },
  { key: "MemoryUtilization", label: "Memory Utilization", color: "#22c55e", icon: "box" },
  { key: "DiskUtilization", label: "Disk Utilization", color: "#eab308", icon: "disk" },
];

export default function InfrastructurePage() {
  const [metrics, setMetrics] = useState({});
  const [instances, setInstances] = useState([]);
  const [instanceId, setInstanceId] = useState("ALL");
  const [selectedRegion, setSelectedRegion] = useState("us-east-1");
  const [timeRange, setTimeRange] = useState("1h");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [instanceState, setInstanceState] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSuccessfulFetch, setLastSuccessfulFetch] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const metricsData = await getMetrics(instanceId, timeRange, compareEnabled);
      setMetrics(metricsData.metrics || {});
      setLastSuccessfulFetch(new Date());
    } catch (err) {
      console.error("Failed to fetch metrics:", err);
    } finally {
      setLoading(false);
    }
  }, [instanceId, timeRange, compareEnabled]);

  const fetchInstances = useCallback(async () => {
    try {
      const data = await getInstances();
      setInstances(data.instances || []);
    } catch (err) {
      console.error("Failed to fetch instances:", err);
      setInstances([]);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchInstances();
    await fetchData();
    setRefreshing(false);
  }, [fetchData, fetchInstances]);

  const handleTriggerDiscovery = useCallback(async () => {
    setRefreshing(true);
    try {
      await triggerDiscovery();
      await fetchInstances();
    } catch (err) {
      console.error("Discovery failed:", err);
    } finally {
      setRefreshing(false);
    }
  }, [fetchInstances]);

  useEffect(() => {
    fetchInstances();
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData, fetchInstances]);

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
    if (!lastSuccessfulFetch) return { label: "LIVE", className: "live" };
    const ageSeconds = (lastSuccessfulFetch.getTime() - timestamp) / 1000;
    if (!Number.isFinite(timestamp) || ageSeconds < 0) return { label: "UNAVAILABLE", className: "no-data" };
    if (ageSeconds > 180) return { label: "STALE", className: "stale" };
    return { label: "LIVE", className: "live" };
  };

  const runningInstances = instances.filter((i) => i.state === "running").length;
  const stoppedInstances = instances.filter((i) => i.state === "stopped").length;
  const terminatedInstances = instances.filter((i) => i.state === "terminated").length;
  const totalInstances = instances.length;

  const statCards = [
    { id: "total-instances", icon: "box", label: "Total Instances", value: totalInstances || "—", foot: "Across all regions", status: totalInstances > 0 ? "healthy" : "unknown" },
    { id: "running-instances", icon: "activity", label: "Running", value: runningInstances || "—", foot: "Actively monitored", status: runningInstances > 0 ? "healthy" : "warning" },
    { id: "stopped-instances", icon: "cpu", label: "Stopped", value: stoppedInstances || "—", foot: "Not monitored", status: stoppedInstances === 0 ? "healthy" : "warning" },
    { id: "terminated-instances", icon: "alert-triangle", label: "Terminated", value: terminatedInstances || "—", foot: "Cleanup needed", status: terminatedInstances === 0 ? "healthy" : "warning" },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Infrastructure"
        subtitle="View and manage your EC2 instances, monitor resource utilization, and track instance health."
        actions={[
          { label: "Refresh", icon: "refresh-cw", onClick: handleRefresh, disabled: refreshing },
          { label: "Discover Instances", icon: "box", onClick: handleTriggerDiscovery, variant: "secondary" },
        ]}
        breadcrumbs={[{ label: "Infrastructure", href: "/infrastructure" }]}
      />

      <FilterToolbar
        instanceId={instanceId}
        instances={instances}
        onInstanceChange={setInstanceId}
        selectedRegion={selectedRegion}
        onRegionChange={setSelectedRegion}
        timeRange={timeRange}
        onTimeRangeChange={setTimeRange}
        compareEnabled={compareEnabled}
        onCompareToggle={setCompareEnabled}
        instanceState={instanceState}
        onInstanceStateChange={setInstanceState}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />

      {loading ? (
        <LoadingState message="Loading infrastructure data…" size="lg" />
      ) : (
        <>
          <section className="stat-grid-section" aria-labelledby="overview-heading">
            <h2 id="overview-heading" className="sr-only">Instance Overview</h2>
            <div className="stat-grid">
              {statCards.map((card) => (
                <SummaryCard key={card.id} {...card} />
              ))}
            </div>
          </section>

          <section className="instances-table-section" aria-labelledby="instances-heading">
            <div className="section-header">
              <h2 id="instances-heading">Instances</h2>
              <DataFreshnessIndicator status="live" lastUpdated={lastSuccessfulFetch} variant="inline" />
            </div>
            {instances.length === 0 ? (
              <EmptyState
                icon="box"
                title="No instances discovered"
                description="Click 'Discover Instances' to scan for EC2 instances in your AWS account."
                action={{ label: "Discover Instances", icon: "box", onClick: handleTriggerDiscovery }}
              />
            ) : (
              <div className="table-container">
                <table className="instances-table" role="grid">
                  <thead>
                    <tr>
                      <th scope="col">Name / ID</th>
                      <th scope="col">Region</th>
                      <th scope="col">Type</th>
                      <th scope="col">State</th>
                      <th scope="col">CPU</th>
                      <th scope="col">Memory</th>
                      <th scope="col">Disk</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {instances.map((inst) => {
                      const fresh = metricFreshness("CPUUtilization");
                      return (
                        <tr key={inst.id}>
                          <td>
                            <strong>{inst.name || inst.id}</strong>
                            <br />
                            <small>{inst.id}</small>
                          </td>
                          <td>{inst.region}</td>
                          <td>{inst.instance_type}</td>
                          <td>
                            <span className={`state-badge state-${inst.state}`}>{inst.state}</span>
                          </td>
                          <td>
                            <MetricCard
                              title=""
                              description=""
                              value={latestValue("CPUUtilization")}
                              freshness={fresh.className}
                              icon="cpu"
                              color="#38bdf8"
                            />
                          </td>
                          <td>
                            <MetricCard
                              title=""
                              description=""
                              value={latestValue("MemoryUtilization")}
                              freshness={metricFreshness("MemoryUtilization").className}
                              icon="box"
                              color="#22c55e"
                            />
                          </td>
                          <td>
                            <MetricCard
                              title=""
                              description=""
                              value={latestValue("DiskUtilization")}
                              freshness={metricFreshness("DiskUtilization").className}
                              icon="disk"
                              color="#eab308"
                            />
                          </td>
                          <td>
                            <button className="btn-icon" title="View details">
                              <Icon name="external-link" size={16} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="metrics-charts" aria-labelledby="charts-heading">
            <h2 id="charts-heading" className="sr-only">Resource Utilization Charts</h2>
            <div className="charts-grid">
              {METRIC_KEYS.map((m) => {
                const curPoints = singleMetrics?.[m.key] || [];
                const prevPoints = compareEnabled ? (metrics.previous?.[m.key] || []) : [];
                return (
                  <MetricChart
                    key={m.key}
                    title={m.label}
                    currentData={curPoints}
                    previousData={prevPoints}
                    color={m.color}
                    showCompare={compareEnabled}
                    metricKey={m.key}
                    instanceId={instanceId}
                    timeRange={timeRange}
                    onTimeRangeChange={setTimeRange}
                    onCompareToggle={setCompareEnabled}
                    emptyMessage={m.key === "MemoryUtilization" || m.key === "DiskUtilization"
                      ? "CloudWatch Agent not configured"
                      : "No metric data available"}
                  />
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}