import { useState } from "react";
import PageHeader from "../components/common/PageHeader";
import LoadingState from "../components/common/LoadingState";
import EmptyState from "../components/common/EmptyState";
import Icon from "../components/common/Icon";

export default function ReportsPage() {
  const [loading] = useState(false);
  const [reports] = useState([
    { id: "rpt-001", name: "Monthly Infrastructure Health", type: "Scheduled", status: "Completed", lastRun: "2026-12-01 06:00", nextRun: "2027-01-01 06:00", format: "PDF" },
    { id: "rpt-002", name: "Incident Summary Q4 2026", type: "On-Demand", status: "Completed", lastRun: "2026-11-15 14:30", nextRun: "—", format: "PDF" },
    { id: "rpt-003", name: "Cost Optimization Analysis", type: "Scheduled", status: "Running", lastRun: "2026-12-09 02:00", nextRun: "2026-12-10 02:00", format: "CSV" },
    { id: "rpt-004", name: "Compliance Audit Trail", type: "On-Demand", status: "Pending", lastRun: "—", nextRun: "—", format: "PDF" },
  ]);

  return (
    <div className="page">
      <PageHeader
        title="Reports"
        subtitle="Generate, schedule, and manage operational reports for infrastructure health, incidents, and compliance."
        actions={[
          { label: "Generate Report", icon: "file", variant: "primary" },
        ]}
        breadcrumbs={[{ label: "Reports", href: "/reports" }]}
      />

      {loading ? (
        <LoadingState message="Loading reports…" size="lg" />
      ) : (
        <>
          <section className="reports-section" aria-labelledby="reports-heading">
            <div className="section-header">
              <h2 id="reports-heading">Report Library</h2>
            </div>

            {reports.length === 0 ? (
              <EmptyState
                icon="file"
                title="No reports available"
                description="Create your first report using the Generate Report button."
                action={{ label: "Generate Report", icon: "file", onClick: () => {} }}
              />
            ) : (
              <div className="table-container">
                <table className="reports-table" role="grid">
                  <thead>
                    <tr>
                      <th scope="col">Report Name</th>
                      <th scope="col">Type</th>
                      <th scope="col">Status</th>
                      <th scope="col">Last Run</th>
                      <th scope="col">Next Run</th>
                      <th scope="col">Format</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => (
                      <tr key={report.id}>
                        <td>
                          <strong>{report.name}</strong>
                        </td>
                        <td>{report.type}</td>
                        <td>
                          <span className={`status-badge status-${report.status.toLowerCase()}`}>
                            {report.status}
                          </span>
                        </td>
                        <td>{report.lastRun}</td>
                        <td>{report.nextRun}</td>
                        <td>{report.format}</td>
                        <td>
                          <button className="btn-icon" title="Download">
                            <Icon name="download" size={16} />
                          </button>
                          <button className="btn-icon" title="Schedule">
                            <Icon name="calendar" size={16} />
                          </button>
                          <button className="btn-icon" title="Delete">
                            <Icon name="trash" size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="report-builder-section">
              <h3>Report Builder (Coming Soon)</h3>
              <p className="coming-soon">Custom report builder with drag-and-drop metrics, scheduling, and export options will be available in a future release.</p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}