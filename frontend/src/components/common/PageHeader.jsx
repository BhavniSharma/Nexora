import Icon from "./Icon";

export default function PageHeader({ title, subtitle, actions, breadcrumbs }) {
  return (
    <section className="page-header" aria-labelledby="page-title">
      <div className="header-content">
        <div className="header-main">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <ol>
                {breadcrumbs.map((crumb, index) => (
                  <li key={crumb.href || index}>
                    {index > 0 && <Icon name="right" size={12} className="crumb-sep" />}
                    {crumb.href ? (
                      <a href={crumb.href} className={index === breadcrumbs.length - 1 ? "current" : ""}>
                        {crumb.label}
                      </a>
                    ) : (
                      <span className="current">{crumb.label}</span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div>
            <h1 id="page-title">{title}</h1>
            {subtitle && <p className="header-subtitle">{subtitle}</p>}
          </div>
        </div>
        {actions && (
          <div className="header-actions">
            {actions.map((action, index) => (
              <button
                key={index}
                className={`btn ${action.variant || "secondary"}`}
                onClick={action.onClick}
                disabled={action.disabled}
                aria-label={action.label}
              >
                {action.icon && <Icon name={action.icon} size={16} />}
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}