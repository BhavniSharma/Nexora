import { Component } from "react";
import Icon from "./Icon";

export default class ErrorBoundary extends Component {
  state = { hasError: false, error: null, errorInfo: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary" role="alert">
          <Icon name="alert-triangle" size={48} className="error-icon" />
          <h2>Something went wrong</h2>
          <p className="error-message">
            An unexpected error occurred while rendering the dashboard.
          </p>
          {this.state.error && (
            <details className="error-details">
              <summary>Error Details</summary>
              <pre>{this.state.error.toString()}</pre>
              {this.state.errorInfo && (
                <pre>{this.state.errorInfo.componentStack}</pre>
              )}
            </details>
          )}
          <button
            className="btn-primary"
            onClick={() => this.setState({ hasError: false, error: null, errorInfo: null })}
          >
            <Icon name="refresh-cw" size={16} />
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}