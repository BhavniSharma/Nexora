import { useState, useEffect, useCallback } from "react";
import PageHeader from "../components/common/PageHeader";
import FilterToolbar from "../components/common/FilterToolbar";
import IncidentTable from "../components/common/IncidentTable";
import IncidentDetails from "../components/common/IncidentDetails";
import EmptyState from "../components/common/EmptyState";
import { getIncidents, getIncidentHistory, getTimeline, getRemediationAudit, getProcessEvidence, postRecommendRemediation, postResolveIncident, getInstances } from "../services/api";

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [history, setHistory] = useState([]);
  const [instances, setInstances] = useState([]);
  const [instanceId, setInstanceId] = useState("ALL");
  const [selectedRegion, setSelectedRegion] = useState("us-east-1");
  const [timeRange, setTimeRange] = useState("1h");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [instanceState, setInstanceState] = useState("all");
  const [loading, setLoading] = useState({});
  const [refreshing, setRefreshing] = useState(false);

  const [recommendations, setRecommendations] = useState({});
  const [auditHistory, setAuditHistory] = useState({});
  const [evidenceHistory, setEvidenceHistory] = useState({});
  const [evidenceLoading, setEvidenceLoading] = useState({});
  const [evidenceErrors, setEvidenceErrors] = useState({});
  const [timelineHistory, setTimelineHistory] = useState({});
  const [timelineLoading, setTimelineLoading] = useState({});

  const [selectedIncident, setSelectedIncident] = useState(null);

  const fetchIncidents = useCallback(async () => {
    try {
      const data = await getIncidents(instanceId);
      setIncidents(data.incidents || []);
    } catch (err) {
      console.error("Failed to fetch incidents:", err);
    }
  }, [instanceId]);

  const fetchHistory = useCallback(async () => {
    try {
      const data = await getIncidentHistory(instanceId);
      setHistory(data.incidents || []);
    } catch (err) {
      console.error("Failed to fetch history:", err);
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
    try {
      const data = await getTimeline(incidentId);
      const events = Array.isArray(data) ? data : data.timeline || data.events || [];
      setTimelineHistory((prev) => ({ ...prev, [incidentId]: events }));
    } catch (err) {
      console.error("Could not load incident timeline:", err);
    } finally {
      setTimelineLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, []);

  const fetchAudit = useCallback(async (incidentId) => {
    try {
      const data = await getRemediationAudit(incidentId);
      setAuditHistory((prev) => ({ ...prev, [incidentId]: data.audit_history }));
    } catch {
      console.error("Could not load audit history");
    }
  }, []);

  const fetchEvidence = useCallback(async (incidentId) => {
    setEvidenceLoading((prev) => ({ ...prev, [incidentId]: true }));
    setEvidenceErrors((prev) => ({ ...prev, [incidentId]: "" }));
    try {
      const data = await getProcessEvidence(incidentId);
      setEvidenceHistory((prev) => ({ ...prev, [incidentId]: data }));
    } catch (err) {
      setEvidenceErrors((prev) => ({ ...prev, [incidentId]: err.message || "Could not load process evidence." }));
    } finally {
      setEvidenceLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, []);

  const requestRemediation = useCallback(async (incidentId) => {
    setLoading((prev) => ({ ...prev, [incidentId]: true }));
    try {
      const data = await postRecommendRemediation(incidentId);
      setRecommendations((prev) => ({ ...prev, [incidentId]: data.recommendation }));
      await fetchAudit(incidentId);
      await fetchTimeline(incidentId);
    } catch (err) {
      console.error("Unable to create recommendation:", err);
    } finally {
      setLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, [fetchAudit, fetchTimeline]);

  const resolveIncident = useCallback(async (incidentId) => {
    setLoading((prev) => ({ ...prev, [incidentId]: true }));
    try {
      await postResolveIncident(incidentId);
      await fetchIncidents();
      await fetchHistory();
      await fetchTimeline(incidentId);
    } catch (err) {
      console.error("Unable to resolve incident:", err);
    } finally {
      setLoading((prev) => ({ ...prev, [incidentId]: false }));
    }
  }, [fetchIncidents, fetchHistory, fetchTimeline]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchInstances();
    await fetchIncidents();
    await fetchHistory();
    setRefreshing(false);
  }, [fetchIncidents, fetchHistory, fetchInstances]);

  useEffect(() => {
    fetchInstances();
    fetchIncidents();
    fetchHistory();
    const interval = setInterval(() => {
      fetchIncidents();
      fetchHistory();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchIncidents, fetchHistory, fetchInstances]);

  useEffect(() => {
    history.forEach((incident) => {
      const incidentId = incident.id;
      const alreadyLoaded = Object.prototype.hasOwnProperty.call(timelineHistory, incidentId);
      if (!alreadyLoaded && !timelineLoading[incidentId]) {
        fetchTimeline(incidentId);
      }
    });
  }, [history, timelineHistory, timelineLoading, fetchTimeline]);

  const handleViewDetails = (incidentId) => {
    const incident = [...incidents, ...history].find(i => i.id === incidentId);
    if (incident) {
      fetchTimeline(incidentId);
      fetchAudit(incidentId);
      fetchEvidence(incidentId);
      setSelectedIncident(incident);
    }
  };

  const handleCloseDetails = () => {
    setSelectedIncident(null);
  };

  return (
    <div className="page">
      <PageHeader
        title="Incidents"
        subtitle="View, investigate, and resolve active and historical incidents across your infrastructure."
        actions={[
          { label: "Refresh", icon: "refresh-cw", onClick: handleRefresh, disabled: refreshing },
        ]}
        breadcrumbs={[{ label: "Incidents", href: "/incidents" }]}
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

      {selectedIncident ? (
        <IncidentDetails
          incident={selectedIncident}
          recommendation={recommendations[selectedIncident.id]}
          auditHistory={auditHistory[selectedIncident.id]}
          evidence={evidenceHistory[selectedIncident.id]}
          evidenceLoading={evidenceLoading[selectedIncident.id]}
          evidenceError={evidenceErrors[selectedIncident.id]}
          onRequestRemediation={requestRemediation}
          onResolve={resolveIncident}
          onFetchEvidence={fetchEvidence}
          loading={loading}
          onClose={handleCloseDetails}
        />
      ) : (
        <>
          <div className="page-tabs">
            <button
              className="tab-btn active"
              onClick={() => setSelectedIncident(null)}
            >
              Active Incidents ({incidents.length})
            </button>
            <button
              className="tab-btn"
              onClick={() => setSelectedIncident(null)}
            >
              History ({history.length})
            </button>
          </div>

          <IncidentTable
            incidents={incidents}
            loading={loading}
            onRequestRemediation={requestRemediation}
            onResolve={resolveIncident}
            onViewDetails={handleViewDetails}
          />

          {incidents.length === 0 && history.length === 0 && (
            <EmptyState
              icon="bell"
              title="No incidents found"
              description="No active or historical incidents match the current filters."
            />
          )}
        </>
      )}
    </div>
  );
}