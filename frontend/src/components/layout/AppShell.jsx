import Sidebar from "../layout/Sidebar";
import Topbar from "../layout/Topbar";
import PlatformFooter from "../common/PlatformFooter";
import ErrorBoundary from "../common/ErrorBoundary";

export default function AppShell({ children }) {
  return (
    <div className="nexora-app" id="top">
      <Sidebar incidentCount={0} isConnected={true} />
      
      <main className="main-content">
        <ErrorBoundary>
          <Topbar
            systemStatus="Monitoring Active"
            systemStatusClass="healthy"
            incidentCount={0}
            onSearch={() => {}}
            onRegionChange={() => {}}
            onRefresh={() => {}}
            selectedRegion="us-east-1"
            awsConnected={true}
            telemetryStatus="Healthy"
            lastSyncTime="—"
            timezone="UTC"
          />
          
          {children}
          
          <PlatformFooter />
        </ErrorBoundary>
      </main>
    </div>
  );
}