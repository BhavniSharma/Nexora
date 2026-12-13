const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8003";

async function handleResponse(res) {
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function getMetrics(instanceId = "ALL", timeRange = "1h", compare = false) {
  const params = new URLSearchParams({
    instance_id: instanceId,
    time_range: timeRange,
    compare: compare.toString(),
  });
  const res = await fetch(`${API_URL}/metrics?${params.toString()}`);
  return handleResponse(res);
}

export async function getIncidents(instanceId) {
  const url = instanceId
    ? `${API_URL}/incidents?instance_id=${encodeURIComponent(instanceId)}`
    : `${API_URL}/incidents`;
  const res = await fetch(url);
  return handleResponse(res);
}

export async function getIncidentHistory(instanceId) {
  const url = instanceId
    ? `${API_URL}/incidents/history?instance_id=${encodeURIComponent(instanceId)}`
    : `${API_URL}/incidents/history`;
  const res = await fetch(url);
  return handleResponse(res);
}

export async function getInstances() {
  const res = await fetch(`${API_URL}/discovery/status`);
  const data = await handleResponse(res);
  return { instances: data.instances || [] };
}

export async function triggerDiscovery() {
  const res = await fetch(`${API_URL}/discovery/trigger`, { method: "POST" });
  return handleResponse(res);
}

export async function getTimeline(incidentId) {
  const res = await fetch(`${API_URL}/incidents/${incidentId}/timeline`);
  return handleResponse(res);
}

export async function getRemediationAudit(incidentId) {
  const res = await fetch(`${API_URL}/incidents/${incidentId}/remediation/audit`);
  return handleResponse(res);
}

export async function getProcessEvidence(incidentId) {
  const res = await fetch(`${API_URL}/incidents/${incidentId}/diagnosis/evidence`);
  return handleResponse(res);
}

export async function postRecommendRemediation(incidentId) {
  const res = await fetch(`${API_URL}/incidents/${incidentId}/remediation/recommend`, {
    method: "POST",
  });
  return handleResponse(res);
}

export async function postResolveIncident(incidentId) {
  const res = await fetch(`${API_URL}/incidents/${incidentId}/resolve`, {
    method: "POST",
  });
  return handleResponse(res);
}

export async function postSimulateSpike(
  metric = "CPUUtilization",
  value = 94.6,
  reason = "Simulated chaos spike / peak workload"
) {
  const res = await fetch(`${API_URL}/intelligence/simulate-spike`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metric, value, reason }),
  });
  return handleResponse(res);
}

// New health check endpoints
export async function checkAWSHealth() {
  const res = await fetch(`${API_URL}/health/aws`);
  return handleResponse(res);
}

export async function checkTelemetryHealth(instanceId = null) {
  const params = instanceId ? `?instance_id=${encodeURIComponent(instanceId)}` : "";
  const res = await fetch(`${API_URL}/health/telemetry${params}`);
  return handleResponse(res);
}

export async function checkAPIHealth() {
  const res = await fetch(`${API_URL}/health`);
  return handleResponse(res);
}

export async function checkAPIReadiness() {
  const res = await fetch(`${API_URL}/health/ready`);
  return handleResponse(res);
}

export async function getAvailableMetrics(instanceId) {
  const res = await fetch(`${API_URL}/metrics/available?instance_id=${encodeURIComponent(instanceId)}`);
  return handleResponse(res);
}