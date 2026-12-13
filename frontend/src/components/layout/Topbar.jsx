import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../common/Icon";

export default function Topbar({
  systemStatus,
  systemStatusClass,
  incidentCount = 0,
  onSearch,
  onRegionChange,
  onRefresh,
  selectedRegion,
  awsConnected,
  telemetryStatus,
  lastSyncTime,
  timezone,
}) {
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const searchRef = useRef(null);
  const notificationsRef = useRef(null);
  const profileRef = useRef(null);
  const regionRef = useRef(null);

  const regions = [
    { value: "us-east-1", label: "US East (N. Virginia)" },
    { value: "us-west-2", label: "US West (Oregon)" },
    { value: "eu-west-1", label: "EU (Ireland)" },
    { value: "ap-south-1", label: "Asia Pacific (Mumbai)" },
    { value: "ap-southeast-1", label: "Asia Pacific (Singapore)" },
  ];

  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) setNotificationsOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (regionRef.current && !regionRef.current.contains(e.target)) setRegionOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    const query = e.target.value;
    if (onSearch) onSearch(query);
  };

  return (
    <header className="topbar" role="banner">
      <div className="topbar-left" ref={searchRef}>
        <div className="search-box-wrapper">
          <label className="search-box" htmlFor="global-search">
            <span aria-hidden="true"><Icon name="search" size={18} /></span>
            <input
              id="global-search"
              type="search"
              aria-label="Search instances, incidents, metrics, logs"
              placeholder={searchOpen ? "Search instances, incidents, metrics, logs..." : "Search…"}
              onChange={handleSearch}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
              autoComplete="off"
            />
            {searchOpen && <kbd className="search-hint">⌘K</kbd>}
          </label>
        </div>

        <div className="aws-selector" ref={regionRef}>
          <button
            className="region-trigger"
            onClick={() => setRegionOpen(!regionOpen)}
            aria-expanded={regionOpen}
            aria-haspopup="listbox"
            aria-label="AWS Region Selector"
            title="AWS Region"
          >
            <Icon name="globe" size={16} />
            <span>{selectedRegion}</span>
            <Icon name={regionOpen ? "up" : "down"} size={12} />
          </button>
          {regionOpen && (
            <ul className="region-dropdown" role="listbox" aria-label="AWS Regions">
              {regions.map((r) => (
                <li
                  key={r.value}
                  role="option"
                  aria-selected={r.value === selectedRegion}
                  onClick={() => { onRegionChange(r.value); setRegionOpen(false); }}
                  className={r.value === selectedRegion ? "selected" : ""}
                >
                  {r.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="topbar-center">
        <div className="system-health" aria-live="polite" aria-atomic="true">
          <div className={`health-indicator ${systemStatusClass}`} title={systemStatus}>
            <i aria-hidden="true" />
            <span>{systemStatus}</span>
          </div>
          <div className="health-sub" title={`AWS: ${awsConnected ? "Connected" : "Disconnected"} • Telemetry: ${telemetryStatus}`}>
            <span className={`conn-dot ${awsConnected ? "connected" : "disconnected"}`} aria-hidden="true" />
            <span>AWS {awsConnected ? "Connected" : "Disconnected"}</span>
            <span className="sep" aria-hidden="true">•</span>
            <span className={`telemetry-dot ${telemetryStatus.toLowerCase().replace(/\s+/g, "-")}`} aria-hidden="true" />
            <span>Telemetry: {telemetryStatus}</span>
          </div>
        </div>
      </div>

      <div className="topbar-right">
        <div className="refresh-control">
          <button
            className="refresh-btn"
            onClick={onRefresh}
            aria-label="Refresh dashboard"
            title="Refresh now"
          >
            <Icon name="refresh-cw" size={18} />
            <span className="sr-only">Refresh</span>
          </button>
          {lastSyncTime && (
            <span className="last-sync" title="Last successful sync">
              <Icon name="clock" size={12} />
              <span>Last sync: {lastSyncTime}</span>
            </span>
          )}
        </div>

        <div className="timezone-display" title={`Timezone: ${timezone}`}>
          <Icon name="globe" size={14} />
          <span>{timezone}</span>
        </div>

        <div className="notifications" ref={notificationsRef}>
          <button
            className="topbar-bell"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-expanded={notificationsOpen}
            aria-haspopup="dialog"
            aria-label={`Notifications${incidentCount > 0 ? `, ${incidentCount} unread` : ""}`}
          >
            <Icon name="bell" size={22} />
            {incidentCount > 0 && <span className="bell-dot" aria-label={`${incidentCount} unread notifications`}>{incidentCount > 9 ? "9+" : incidentCount}</span>}
          </button>
          {notificationsOpen && (
            <div className="notifications-dropdown" role="dialog" aria-label="Notifications">
              <div className="notifications-header">
                <h3>Notifications</h3>
                {incidentCount > 0 && <button className="mark-all-read" onClick={() => {}}>Mark all read</button>}
              </div>
              <div className="notifications-list">
                {incidentCount > 0 ? (
                  <div className="notification-item unread">
                    <Icon name="alert-triangle" size={18} className="critical" />
                    <div>
                      <strong>{incidentCount} Active Incident{incidentCount !== 1 ? "s" : ""}</strong>
                      <span>Requires attention</span>
                    </div>
                  </div>
                ) : (
                  <div className="notification-item empty">
                    <Icon name="check-circle" size={18} className="healthy" />
                    <div>
                      <strong>All clear</strong>
                      <span>No active notifications</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="profile" ref={profileRef}>
          <button
            className="topbar-avatar"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            aria-label="User menu"
          >
            BS
          </button>
          {profileOpen && (
            <div className="profile-dropdown" role="menu" aria-label="User menu">
              <div className="profile-header">
                <span className="avatar-circle" aria-hidden="true">BS</span>
                <div>
                  <strong>Bhavni Sharma</strong>
                  <small>Cloud Engineer</small>
                </div>
              </div>
              <hr />
              <button className="profile-item" role="menuitem">
                <Icon name="user" size={16} />
                <span>Profile</span>
              </button>
              <button className="profile-item" role="menuitem" onClick={() => { navigate("/settings"); setProfileOpen(false); }}>
                <Icon name="settings" size={16} />
                <span>Settings</span>
              </button>
              <button className="profile-item" role="menuitem">
                <Icon name="help-circle" size={16} />
                <span>Help & Docs</span>
              </button>
              <hr />
              <button className="profile-item danger" role="menuitem">
                <Icon name="log-out" size={16} />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}