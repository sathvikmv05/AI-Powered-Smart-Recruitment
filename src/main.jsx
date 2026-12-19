import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught error:", error, errorInfo);
    this.setState({ errorInfo });
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "2.5rem", background: "#0b0f19", color: "#f87171", minHeight: "100vh", fontFamily: "monospace" }}>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "1rem", color: "#ef4444" }}>🚨 Component Render Exception</h2>
          <div style={{ background: "#111827", padding: "1.25rem", borderRadius: "10px", border: "1px solid #ef444450", color: "#fca5a5", fontSize: "0.9rem", whiteSpace: "pre-wrap" }}>
            {this.state.error && (this.state.error.stack || this.state.error.message || String(this.state.error))}
            {"\n\nComponent Hierarchy:\n"}
            {this.state.errorInfo && this.state.errorInfo.componentStack}
          </div>
          <button
            onClick={() => { localStorage.clear(); window.location.reload(); }}
            style={{ marginTop: "1.5rem", padding: "0.6rem 1.25rem", background: "#6366f1", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold" }}
          >
            Reset Cache & Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)
