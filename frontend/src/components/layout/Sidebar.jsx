import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "../common/Icon";

export default function Sidebar({ incidentCount = 0, isConnected = true }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { key: "dashboard", label: "Dashboard", icon: "home", path: "/dashboard" },
    { key: "infrastructure", label: "Infrastructure", icon: "box", path: "/infrastructure" },
    { key: "incidents", label: "Incidents", icon: "bell", path: "/incidents", badge: incidentCount },
    { key: "timeline", label: "Timeline", icon: "activity", path: "/timeline" },
    { key: "history", label: "History", icon: "clock", path: "/history" },
    { key: "alerts", label: "Alerts", icon: "activity", path: "/alerts" },
    { key: "reports", label: "Reports", icon: "file", path: "/reports" },
    { key: "integrations", label: "Integrations", icon: "puzzle", path: "/integrations" },
    { key: "settings", label: "Settings", icon: "layers", path: "/settings" },
  ];

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 980) setMobileOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`} role="navigation" aria-label="Main navigation">
      <div className="sidebar-header">
        <Link className="sidebar-brand" to="/dashboard" aria-label="NEXORA Home">
          <span className="brand-logo" aria-hidden="true">N</span>
          {!collapsed && (
            <span className="brand-text">
              <strong>NEXORA</strong>
              <small>Cloud Incident Intelligence</small>
            </span>
          )}
        </Link>
        {!collapsed && (
          <button
            className="sidebar-toggle"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
            <Icon name={collapsed ? "right" : "left"} size={18} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.key}
              to={item.path}
              className={`sidebar-link ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="nav-icon" aria-hidden="true"><Icon name={item.icon} /></span>
              {!collapsed && <span>{item.label}</span>}
              {item.badge && item.badge > 0 && !collapsed && (
                <span className="nav-badge" aria-label={`${item.badge} active incidents`}>{item.badge}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="side-bottom">
        <div className="conn-box" title={isConnected ? "AWS Connected" : "AWS Disconnected"}>
          <Icon name="cloud" size={18} />
          {!collapsed && <span>{isConnected ? "Connected to AWS" : "Disconnected"}</span>}
          <i className={`conn-dot ${isConnected ? "" : "down"}`} aria-hidden="true" />
        </div>

        <div className="side-user">
          <span className="avatar-circle" aria-hidden="true">BS</span>
          {!collapsed && <strong>Bhavni Sharma</strong>}
          {!collapsed && <span className="side-user-arrow"><Icon name="right" size={16} /></span>}
        </div>
      </div>

      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}
    </aside>
  );
}