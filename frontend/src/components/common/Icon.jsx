
const ICONS = {
  home: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10",

  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M10 21a2 2 0 0 0 4 0",

  box: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z M3.27 6.96L12 12.01l8.73-5.05 M12 22.08V12",

  cpu: "M5 5h14v14H5z M9 9h6v6H9z M9 1v4 M15 1v4 M9 19v4 M15 19v4 M19 9h4 M19 15h4 M1 9h4 M1 15h4",

  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z M9 12l2 2 4-4",

  search: "M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16z M21 21l-4.35-4.35",

  bulb: "M9 18h6 M10 22h4 M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z",

  calendar: "M3 4h18v18H3z M16 2v4 M8 2v4 M3 10h18",

  down: "M6 9l6 6 6-6",
  up: "M18 15l-6-6-6 6",
  right: "M9 18l6-6-6-6",
  left: "M15 18l-6-6 6-6",

  arrow: "M5 12h14 M13 6l6 6-6 6",
  upright: "M7 17L17 7 M7 7h10v10",

  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 6v6l4 2",

  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8",

  cloud: "M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z",

  activity: "M22 12h-4l-3 9L9 3l-3 9H2",

  disk: "M12 3c4.97 0 9 1.34 9 3s-4.03 3-9 3-9-1.34-9-3 4.03-3 9-3z M3 6v6c0 1.66 4.03 3 9 3s9-1.34 9-3V6 M3 12v6c0 1.66 4.03 3 9 3s9-1.34 9-3v-6",

  monitor: "M4 4h16c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M8 22h8 M12 18v4",

  compare: "M7 4v16 M7 4l-4 4 M7 4l4 4 M17 20V4 M17 20l-4-4 M17 20l4-4",

  network: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M2 12h20 M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",

  layers: "M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5",

  puzzle: "M19.439 7.85c0-1.571-1.274-2.85-2.846-2.85a2.848 2.848 0 0 0-2.848 2.85v.714H9.255v-.714a2.85 2.85 0 1 0-5.698 0v.714H2v8.572h1.557v.714a2.85 2.85 0 1 0 5.698 0v-.714h4.49v.714a2.85 2.85 0 1 0 5.694 0v-.714H22V7.85h-2.561z",

  globe: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M2 12h20 M12 2a15 15 0 0 1 0 20 M12 2a15 15 0 0 0 0 20",

  "chevron-down": "M6 9l6 6 6-6",
  "chevron-up": "M6 15l6-6 6 6",
  "chevron-left": "M15 18l-6-6 6-6",
  "chevron-right": "M9 18l6-6-6-6",

  plus: "M12 5v14 M5 12h14",
  minus: "M5 12h14",

  download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3",

  trash: "M3 6h18 M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6 M9 6V3h6v3 M10 11v6 M14 11v6",

  save: "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z M7 3v6h10 M7 21v-8h10v8",

  link: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71 M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",

  unlink: "M10 13l4-4 M8 16l-2 2a3 3 0 0 1-4-4l4-4 M16 8l2-2a3 3 0 0 1 4 4l-4 4 M3 3l18 18",

  hash: "M4 9h16 M4 15h16 M10 3L8 21 M16 3l-2 18",

  "refresh-cw": "M20 7v5h-5 M4 17v-5h5 M5.5 7a8 8 0 0 1 13.8-1L20 12 M4 12l.7 6A8 8 0 0 0 18.5 17",

  loader: "M12 2v4 M12 18v4 M4.93 4.93l2.83 2.83 M16.24 16.24l2.83 2.83 M2 12h4 M18 12h4 M4.93 19.07l2.83-2.83 M16.24 7.76l2.83-2.83",

  "help-circle": "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4 M12 17h.01",

  "log-out": "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9",

  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",

  settings: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",

  "external-link": "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6 M15 3h6v6 M10 14L21 3",

  "alert-circle": "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 8v4 M12 16h.01",

  "alert-triangle": "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01",

  "check-circle": "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9 12l2 2 4-4",

  check: "M5 12l4 4L19 6",
  close: "M18 6L6 18 M6 6l12 12",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  filter: "M4 4h16l-6 7v7l-4 2v-9z",
  zap: "M13 2L3 14h8l-1 8 11-12h-8l1-8z",
  server: "M3 3h18v8H3z M3 13h18v8H3z M7 7h.01 M7 17h.01",
};

export default function Icon({
  name,
  size = 22,
  spin = false,
  className = "",
  strokeWidth = 1.7,
  style,
  ...props
}) {
  const path = ICONS[name];

  if (!path) {
    return null;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`icon icon-${name} ${className}`.trim()}
      aria-hidden="true"
      focusable="false"
      style={{
        flexShrink: 0,
        ...style,
        ...(spin
          ? { animation: "spin 1s linear infinite" }
          : {}),
      }}
      {...props}
    >
      <path d={path} />
    </svg>
  );
}
