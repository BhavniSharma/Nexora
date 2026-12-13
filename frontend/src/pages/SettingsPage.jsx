import { useState } from "react";
import PageHeader from "../components/common/PageHeader";
import Icon from "../components/common/Icon";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [loading, setLoading] = useState(false);

  const tabs = [
    { id: "general", label: "General", icon: "settings" },
    { id: "aws", label: "AWS Configuration", icon: "cloud" },
    { id: "notifications", label: "Notifications", icon: "bell" },
    { id: "appearance", label: "Appearance", icon: "monitor" },
    { id: "security", label: "Security", icon: "shield" },
  ];

  const handleSave = async (section) => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));
    setLoading(false);
    console.log(`Saved ${section} settings`);
  };

  return (
    <div className="page">
      <PageHeader
        title="Settings"
        subtitle="Configure NEXORA preferences, AWS connections, notifications, and security settings."
        actions={[
          { label: "Save Changes", icon: "save", onClick: () => handleSave(activeTab), disabled: loading, variant: "primary" },
        ]}
        breadcrumbs={[{ label: "Settings", href: "/settings" }]}
      />

      <div className="settings-layout">
        <nav className="settings-sidebar" aria-label="Settings categories">
          <ul>
            {tabs.map((tab) => (
              <li key={tab.id}>
                <button
                  className={`settings-tab ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon name={tab.icon} size={18} />
                  <span>{tab.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="settings-content">
          {activeTab === "general" && (
            <section className="settings-panel" aria-labelledby="general-heading">
              <h2 id="general-heading">General Settings</h2>
              <div className="setting-group">
                <h3>Application</h3>
                <div className="setting-item">
                  <label htmlFor="timezone">Timezone</label>
                  <select id="timezone" defaultValue="UTC" className="setting-input">
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time (US)</option>
                    <option value="America/Los_Angeles">Pacific Time (US)</option>
                    <option value="Europe/London">London</option>
                    <option value="Europe/Paris">Paris</option>
                    <option value="Asia/Tokyo">Tokyo</option>
                    <option value="Asia/Singapore">Singapore</option>
                  </select>
                </div>
                <div className="setting-item">
                  <label htmlFor="date-format">Date Format</label>
                  <select id="date-format" defaultValue="MM/DD/YYYY" className="setting-input">
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div className="setting-item">
                  <label htmlFor="refresh-interval">Auto-refresh Interval</label>
                  <select id="refresh-interval" defaultValue="30" className="setting-input">
                    <option value="10">10 seconds</option>
                    <option value="30">30 seconds</option>
                    <option value="60">1 minute</option>
                    <option value="300">5 minutes</option>
                  </select>
                </div>
              </div>

              <div className="setting-group">
                <h3>Dashboard</h3>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="show-comparison" defaultChecked />
                  <label htmlFor="show-comparison">Enable comparison mode by default</label>
                </div>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="compact-mode" />
                  <label htmlFor="compact-mode">Compact mode (denser layout)</label>
                </div>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="animate-charts" defaultChecked />
                  <label htmlFor="animate-charts">Animate chart transitions</label>
                </div>
              </div>
            </section>
          )}

          {activeTab === "aws" && (
            <section className="settings-panel" aria-labelledby="aws-heading">
              <h2 id="aws-heading">AWS Configuration</h2>
              <div className="setting-group">
                <h3>Credentials</h3>
                <p className="setting-description">
                  NEXORA uses the standard AWS credential chain (environment variables, ~/.aws/credentials, EC2/ECS instance profiles).
                  No credentials are stored in the application.
                </p>
                <div className="setting-item">
                  <label htmlFor="default-region">Default Region</label>
                  <select id="default-region" defaultValue="us-east-1" className="setting-input">
                    <option value="us-east-1">US East (N. Virginia)</option>
                    <option value="us-west-2">US West (Oregon)</option>
                    <option value="eu-west-1">EU (Ireland)</option>
                    <option value="ap-south-1">Asia Pacific (Mumbai)</option>
                    <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
                  </select>
                </div>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="cross-account" />
                  <label htmlFor="cross-account">Enable cross-account access (requires IAM role configuration)</label>
                </div>
              </div>

              <div className="setting-group">
                <h3>Monitoring</h3>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="detailed-monitoring" defaultChecked />
                  <label htmlFor="detailed-monitoring">Enable detailed monitoring for EC2 instances</label>
                </div>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="cloudwatch-agent" />
                  <label htmlFor="cloudwatch-agent">Expect CloudWatch Agent for memory/disk metrics</label>
                </div>
                <div className="setting-item">
                  <label htmlFor="metric-retention">Metric Retention Period</label>
                  <select id="metric-retention" defaultValue="90" className="setting-input">
                    <option value="30">30 days</option>
                    <option value="90">90 days</option>
                    <option value="180">180 days</option>
                    <option value="365">1 year</option>
                  </select>
                </div>
              </div>

              <div className="setting-group">
                <h3>Discovery</h3>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="auto-discover" defaultChecked />
                  <label htmlFor="auto-discover">Auto-discover instances on startup</label>
                </div>
                <div className="setting-item">
                  <label htmlFor="discovery-interval">Discovery Interval</label>
                  <select id="discovery-interval" defaultValue="3600" className="setting-input">
                    <option value="300">5 minutes</option>
                    <option value="900">15 minutes</option>
                    <option value="3600">1 hour</option>
                    <option value="86400">24 hours</option>
                  </select>
                </div>
              </div>
            </section>
          )}

          {activeTab === "notifications" && (
            <section className="settings-panel" aria-labelledby="notifications-heading">
              <h2 id="notifications-heading">Notifications</h2>
              <div className="setting-group">
                <h3>In-App Notifications</h3>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="notify-critical" defaultChecked />
                  <label htmlFor="notify-critical">Critical incidents</label>
                </div>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="notify-warning" defaultChecked />
                  <label htmlFor="notify-warning">Warning incidents</label>
                </div>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="notify-info" />
                  <label htmlFor="notify-info">Info incidents</label>
                </div>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="notify-remediation" defaultChecked />
                  <label htmlFor="notify-remediation">Remediation completed</label>
                </div>
              </div>

              <div className="setting-group">
                <h3>Email Notifications (Coming Soon)</h3>
                <p className="setting-description">Email notification configuration will be available in a future release.</p>
              </div>

              <div className="setting-group">
                <h3>Webhook Notifications (Coming Soon)</h3>
                <p className="setting-description">Custom webhook endpoints for incident alerts will be available in a future release.</p>
              </div>
            </section>
          )}

          {activeTab === "appearance" && (
            <section className="settings-panel" aria-labelledby="appearance-heading">
              <h2 id="appearance-heading">Appearance</h2>
              <div className="setting-group">
                <h3>Theme</h3>
                <div className="setting-item">
                  <fieldset>
                    <legend>Color Theme</legend>
                    <div className="radio-group">
                      <label>
                        <input type="radio" name="theme" value="dark" defaultChecked />
                        <span>Dark</span>
                      </label>
                      <label>
                        <input type="radio" name="theme" value="light" />
                        <span>Light</span>
                      </label>
                      <label>
                        <input type="radio" name="theme" value="system" />
                        <span>System</span>
                      </label>
                    </div>
                  </fieldset>
                </div>
                <div className="setting-item">
                  <fieldset>
                    <legend>Accent Color</legend>
                    <div className="color-options">
                      <button className="color-option active" style={{ background: "#A78BFA" }} title="Purple (default)" />
                      <button className="color-option" style={{ background: "#38BDF8" }} title="Blue" />
                      <button className="color-option" style={{ background: "#22C55E" }} title="Green" />
                      <button className="color-option" style={{ background: "#FBBF24" }} title="Amber" />
                      <button className="color-option" style={{ background: "#EF4444" }} title="Red" />
                    </div>
                  </fieldset>
                </div>
              </div>

              <div className="setting-group">
                <h3>Density</h3>
                <div className="setting-item">
                  <fieldset>
                    <legend>Layout Density</legend>
                    <div className="radio-group">
                      <label>
                        <input type="radio" name="density" value="comfortable" defaultChecked />
                        <span>Comfortable</span>
                      </label>
                      <label>
                        <input type="radio" name="density" value="compact" />
                        <span>Compact</span>
                      </label>
                      <label>
                        <input type="radio" name="density" value="spacious" />
                        <span>Spacious</span>
                      </label>
                    </div>
                  </fieldset>
                </div>
              </div>

              <div className="setting-group">
                <h3>Sidebar</h3>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="sidebar-collapsed" />
                  <label htmlFor="sidebar-collapsed">Start with sidebar collapsed</label>
                </div>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="sidebar-tooltips" defaultChecked />
                  <label htmlFor="sidebar-tooltips">Show tooltips on collapsed sidebar</label>
                </div>
              </div>
            </section>
          )}

          {activeTab === "security" && (
            <section className="settings-panel" aria-labelledby="security-heading">
              <h2 id="security-heading">Security</h2>
              <div className="setting-group">
                <h3>Authentication (Coming Soon)</h3>
                <p className="setting-description">SSO, RBAC, and API key management will be available in a future release.</p>
              </div>

              <div className="setting-group">
                <h3>Session</h3>
                <div className="setting-item">
                  <label htmlFor="session-timeout">Session Timeout</label>
                  <select id="session-timeout" defaultValue="480" className="setting-input">
                    <option value="60">1 hour</option>
                    <option value="480">8 hours</option>
                    <option value="1440">24 hours</option>
                    <option value="0">Never</option>
                  </select>
                </div>
              </div>

              <div className="setting-group">
                <h3>Audit Log</h3>
                <div className="setting-item checkbox">
                  <input type="checkbox" id="audit-enabled" defaultChecked />
                  <label htmlFor="audit-enabled">Enable audit logging for all actions</label>
                </div>
                <div className="setting-item">
                  <label htmlFor="audit-retention">Audit Log Retention</label>
                  <select id="audit-retention" defaultValue="365" className="setting-input">
                    <option value="90">90 days</option>
                    <option value="180">180 days</option>
                    <option value="365">1 year</option>
                    <option value="730">2 years</option>
                  </select>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}