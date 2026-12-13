import { useState } from "react";
import PageHeader from "../components/common/PageHeader";
import LoadingState from "../components/common/LoadingState";
import EmptyState from "../components/common/EmptyState";
import Icon from "../components/common/Icon";
import StatusIndicator from "../components/common/StatusIndicator";

export default function IntegrationsPage() {
  const [loading] = useState(false);
  const [integrations] = useState([
    { id: "aws", name: "Amazon Web Services", category: "Cloud Provider", status: "connected", lastSync: "2026-12-09 18:30", config: { regions: 5, accounts: 1 } },
    { id: "slack", name: "Slack", category: "Notifications", status: "disconnected", lastSync: "—", config: { channels: 0 } },
    { id: "pagerduty", name: "PagerDuty", category: "Incident Management", status: "disconnected", lastSync: "—", config: { services: 0 } },
    { id: "datadog", name: "Datadog", category: "Observability", status: "disconnected", lastSync: "—", config: { dashboards: 0 } },
    { id: "jira", name: "Jira", category: "Ticketing", status: "disconnected", lastSync: "—", config: { projects: 0 } },
    { id: "github", name: "GitHub", category: "CI/CD", status: "disconnected", lastSync: "—", config: { repos: 0 } },
  ]);

  return (
    <div className="page">
      <PageHeader
        title="Integrations"
        subtitle="Connect NEXORA with your existing tooling for notifications, incident management, and observability."
        actions={[
          { label: "Add Integration", icon: "plus", variant: "primary" },
        ]}
        breadcrumbs={[{ label: "Integrations", href: "/integrations" }]}
      />

      {loading ? (
        <LoadingState message="Loading integrations…" size="lg" />
      ) : (
        <section className="integrations-section" aria-labelledby="integrations-heading">
          <div className="section-header">
            <h2 id="integrations-heading">Connected Services</h2>
          </div>

          {integrations.length === 0 ? (
            <EmptyState
              icon="puzzle"
              title="No integrations configured"
              description="Add your first integration to connect NEXORA with external services."
              action={{ label: "Add Integration", icon: "plus", onClick: () => {} }}
            />
          ) : (
            <div className="integrations-grid">
              {integrations.map((integration) => (
                <article key={integration.id} className="integration-card">
                  <div className="integration-header">
                    <div className="integration-icon">
                      <Icon name={integration.id === "aws" ? "cloud" : integration.id === "slack" ? "hash" : integration.id === "pagerduty" ? "alert-triangle" : integration.id === "datadog" ? "activity" : integration.id === "jira" ? "file" : "github"} size={24} />
                    </div>
                    <div>
                      <h3>{integration.name}</h3>
                      <span className="integration-category">{integration.category}</span>
                    </div>
                    <StatusIndicator status={integration.status} size="sm" />
                  </div>
                  <div className="integration-details">
                    <dl>
                      <div><dt>Status</dt><dd><StatusIndicator status={integration.status} /></dd></div>
                      <div><dt>Last Sync</dt><dd>{integration.lastSync}</dd></div>
                      {integration.config.regions && <div><dt>Regions</dt><dd>{integration.config.regions}</dd></div>}
                      {integration.config.channels && <div><dt>Channels</dt><dd>{integration.config.channels}</dd></div>}
                      {integration.config.services && <div><dt>Services</dt><dd>{integration.config.services}</dd></div>}
                      {integration.config.dashboards && <div><dt>Dashboards</dt><dd>{integration.config.dashboards}</dd></div>}
                      {integration.config.projects && <div><dt>Projects</dt><dd>{integration.config.projects}</dd></div>}
                      {integration.config.repos && <div><dt>Repositories</dt><dd>{integration.config.repos}</dd></div>}
                    </dl>
                  </div>
                  <div className="integration-actions">
                    {integration.status === "connected" ? (
                      <>
                        <button className="btn-secondary" title="Configure">
                          <Icon name="settings" size={16} /> Configure
                        </button>
                        <button className="btn-secondary" title="Disconnect">
                          <Icon name="unlink" size={16} /> Disconnect
                        </button>
                      </>
                    ) : (
                      <button className="btn-primary" title="Connect">
                        <Icon name="link" size={16} /> Connect
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="available-integrations">
            <h3>Available Integrations</h3>
            <p className="coming-soon">Additional integrations including Microsoft Teams, Opsgenie, ServiceNow, Splunk, and more will be available in future releases.</p>
          </div>
        </section>
      )}
    </div>
  );
}