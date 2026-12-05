import React from "react";

// Show a helpful recovery screen if a page fails to render.
export default class AppErrorBoundary extends React.Component {
  state = { hasError: false };

  // Switch to the recovery screen after a render error.
  static getDerivedStateFromError() {
    return { hasError: true };
  }

  // Keep technical details in the developer console.
  componentDidCatch(error) {
    console.error("APP_RENDER_FAILED", error);
  }

  // Reload the app without changing saved data.
  handleRetry = () => {
    window.location.reload();
  };

  // Render the page or its recovery screen.
  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="boot-screen" dir="rtl">
        <section className="startup-card" role="alert">
          <div className="startup-mark" aria-hidden="true">
            م
          </div>
          <p className="eyebrow">مين طالب شو؟</p>
          <h1>تعذّر عرض الصفحة</h1>
          <p>أعد تحميل الصفحة للمحاولة مرة أخرى.</p>
          <button type="button" onClick={this.handleRetry}>
            إعادة المحاولة
          </button>
        </section>
      </main>
    );
  }
}
