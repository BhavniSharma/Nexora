import { useState, useEffect, useCallback } from "react";
import PageHeader from "../components/common/PageHeader";
import FilterToolbar from "../components/common/FilterToolbar";
import LoadingState from "../components/common/LoadingState";
import EmptyState from "../components/common/EmptyState";
import DataFreshnessIndicator from "../components/common/DataFreshnessIndicator";
import Icon from "../components/common/Icon";
import { getIncidentHistory, getTimeline, getInstances, triggerDiscovery } from "../services/api";
import { formatTimelineTime } from "../utils/helpers";

export default function TimelinePage() {
  const [history, setHistory] = useState([]);
  const [instances, setInstances] = useState([]);
  const [instanceId, setInstanceId] = useState("ALL");
  const [selectedRegion, setSelectedRegion] = useState("us-east-1");
  const [timeRange, setTimeRange] = useState("1h");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [instanceState, setInstanceState] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSuccessfulFetch, setLastSuccessfulFetch] = useState(null);

  const [timelineHistory, setTimelineHistory] = useState({});
  const [timelineLoading, setTimelineLoading] = useState({});
  const [timelineErrors, setTimelineErrors] = useState({});
  const [showAll, setShowAll] = useState(false);

  const fetchHistory = useCallback(async () => {
    try {
      const data = await getIncidentHistory(instanceId);
      setHistory(data.incidents || []);
      setLastSuccessfulFetch(new Date());
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setLoading(false);
    }
  }, [instanceId]);

  const fetchInstances = useCallback(async () => {
    try {
      const data = await getInstances();
      setInstances(data.instances || []);
    } catch (err) {
      console.error("Failed to fetch instances:", err);
      setInstances([]);
    }
  }, []);

  const fetchTimeline = useCallback(async (incidentId) => {
    setTimelineLoading((prev) => ({ ...prev, [incidentId]: true }));
    setTimelineErrors((prev) => ({ ...prev, [incidentId]: "" }));
    try {
      const data = await getTimeline(incidentId);
      const events = Array.isArray(data) ? data : data.timeline || data.events || [];
      setTimelineHistory((prev) => ({ ...prev, [incidentId]: events }));
    } catch (err) {
      setTimelineErrors((prev) => ({ ...prev, [incidentId]: err.message || "Could not load incident timeline." }));
    } finally {
      setTimelineLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, []);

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

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchInstances();
    await fetchHistory();
    setRefreshing(false);
  }, [fetchHistory, fetchInstances]);

  useEffect(() => {
    fetchInstances();
    fetchHistory();
    const interval = setInterval(fetchHistory, 30000);
    return () => clearInterval(interval);
  }, [fetchHistory, fetchInstances]);

  useEffect(() => {
    history.forEach((incident) => {
      const incidentId = incident.id;
      const alreadyLoaded = Object.prototype.hasOwnProperty.call(timelineHistory, incidentId);
      if (!alreadyLoaded && !timelineLoading[incidentId]) {
        fetchTimeline(incidentId);
      }
    });
  }, [history, timelineHistory, timelineLoading, fetchTimeline]);

  const displayHistory = showAll ? history : history.slice(0, 3);

  return (
    <div className="page">
      <PageHeader
        title="Timeline"
        subtitle="View recorded detection, diagnosis, remediation audit, and recovery events from incident history."
        actions={[
          { label: "Refresh", icon: "refresh-cw", onClick: handleRefresh, disabled: refreshing },
          { label: "Discover", icon: "box", onClick: handleTriggerDiscovery, variant: "secondary" },
        ]}
        breadcrumbs={[{ label: "Timeline", href: "/timeline" }]}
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
        <LoadingState message="Loading timeline data…" size="lg" />
      ) : (
        <section className="timeline-panel" aria-labelledby="timeline-heading">
          <div className="panel-header">
            <h2 id="timeline-heading">Incident Timeline</h2>
            <div className="panel-meta">
              <DataFreshnessIndicator status="live" lastUpdated={lastSuccessfulFetch} variant="inline" />
              <button className="view-all-btn" onClick={() => setShowAll(!showAll)}>
                {showAll ? "Show Less" : "View All"} <Icon name="arrow" size={14} />
              </button>
            </div>
          </div>

          <div className="timeline-list">
            {displayHistory.length === 0 ? (
              <EmptyState
                icon="activity"
                title="No timeline events available"
                description="No incident history found for the selected filters."
              />
            ) : (
              displayHistory.map((incident) => {
                const events = timelineHistory[incident.id];
                const isOpen = incident.status !== "RESOLVED";

                return (
                  <div className="timeline-item" key={incident.id}>
                    <div className={`timeline-marker ${isOpen ? "open" : "resolved"}`} />
                    <div className="timeline-content">
                      <div className="timeline-item-heading">
                        <strong>Incident #{incident.id} — {incident.metric}</strong>
                        <span className={`timeline-status ${isOpen ? "open" : "resolved"}`}>
                          {incident.status}
                        </span>
                      </div>
                      <p>{incident.message}</p>
                      <p className="timeline-time">
                        <strong>Detected:</strong> {formatTimelineTime(incident.created_at)}
                      </p>
                      {incident.resolved_at && (
                        <p className="timeline-time">
                          <strong>Resolved:</strong> {formatTimelineTime(incident.resolved_at)}
                        </p>
                      )}
                      <p className="timeline-time">
                        <strong>Recorded value:</strong> {incident.value}% ·{" "}
                        <strong>Threshold:</strong> {incident.threshold}%
                      </p>

                      <div className="timeline-events">
                        <h4>Recorded Events</h4>
                        {timelineLoading[incident.id] ? (
                          <div className="loading-inline">
                            <Icon name="loader" size={16} spin />
                            <span>Loading incident events…</span>
                          </div>
                        ) : timelineErrors[incident.id] ? (
                          <div className="error-inline">
                            <p className="error">{timelineErrors[incident.id]}</p>
                            <button className="btn-secondary" onClick={() => fetchTimeline(incident.id)}>
                              <Icon name="refresh-cw" size={14} /> Retry
                            </button>
                          </div>
                        ) : !events ? (
                          <button className="btn-secondary" onClick={() => fetchTimeline(incident.id)}>
                            <Icon name="activity" size={14} /> Load timeline events
                          </button>
                        ) : events.length === 0 ? (
                          <p className="empty-inline">No detailed events recorded for this incident.</p>
                        ) : (
                          <ol className="timeline-event-list">
                            {events.map((event, index) => {
                              const details = event.details || {};
                              return (
                                <li key={`${incident.id}-${event.event_type || "event"}-${index}`}>
                                  <div className="timeline-event-heading">
                                    <strong className="timeline-event-title">
                                      {event.title || event.event_type || "Incident event"}
                                    </strong>
                                    <span className="timeline-event-timestamp">
                                      {formatTimelineTime(event.timestamp)}
                                    </span>
                                  </div>
                                  {details.message && <p>{details.message}</p>}
                                  {details.metric && <p className="timeline-time"><strong>Metric:</strong> {details.metric}</p>}
                                  {details.value !== undefined && <p className="timeline-time"><strong>Value:</strong> {details.value}%</p>}
                                  {details.threshold !== undefined && <p className="timeline-time"><strong>Threshold:</strong> {details.threshold}%</p>}
                                  {details.severity && <p className="timeline-time"><strong>Severity:</strong> {details.severity}</p>}
                                  {details.snapshot_id !== undefined && <p className="timeline-time"><strong>Snapshot ID:</strong> {details.snapshot_id}</p>}
                                  {details.capture_reason && <p className="timeline-time"><strong>Capture reason:</strong> {details.capture_reason.replace(/_/g, " ")}</p>}
                                  {details.collection_status && <p className="timeline-time"><strong>Collection status:</strong> {details.collection_status}</p>}
                                  {details.action && <p className="timeline-time"><strong>Action:</strong> {details.action}</p>}
                                  {details.mode && <p className="timeline-time"><strong>Mode:</strong> {details.mode}</p>}
                                  {details.executed !== undefined && <p className="timeline-time"><strong>Executed:</strong> {details.executed ? "Yes" : "No"}</p>}
                                  {details.result && <p className="timeline-time"><strong>Result:</strong> {details.result}</p>}
                                  {details.audit_id !== undefined && <p className="timeline-time"><strong>Audit ID:</strong> {details.audit_id}</p>}
                                </li>
                              );
                            })}
                          </ol>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {!showAll && history.length > 3 && (
              <p className="empty-copy" style={{ textAlign: "center", marginTop: 10 }}>
                {history.length - 3} more incident(s) in storage. Click "View All" to see them.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}