import React from "react";
import { createRoot } from "react-dom/client";
import AppErrorBoundary from "./components/AppErrorBoundary.jsx";
import "./styles.css";

const root = createRoot(document.getElementById("root"));

// Keep the page visible while startup is still running.
function StartupScreen({ failed = false }) {
  return (
    <main className="boot-screen" dir="rtl">
      <section className="startup-card" aria-live="polite">
        <div className="startup-mark" aria-hidden="true">
          م
        </div>
        <p className="eyebrow">مين طالب شو؟</p>
        <h1>{failed ? "تعذّر فتح الصفحة" : "نجهّز طلباتك..."}</h1>
        <p role={failed ? "alert" : "status"}>
          {failed
            ? "أعد تحميل الصفحة للمحاولة مرة أخرى."
            : "لحظات وتكون كل التفاصيل أمامك."}
        </p>
        {failed ? (
          <button type="button" onClick={() => window.location.reload()}>
            إعادة المحاولة
          </button>
        ) : (
          <span className="loading-dots" aria-hidden="true">
            •••
          </span>
        )}
      </section>
    </main>
  );
}

root.render(<StartupScreen />);

// Start the API before mounting pages that make requests.
async function startApplication() {
  try {
    const { startMocking } = await import("./mocks/browser.js");
    await startMocking();
    const { default: App } = await import("./App.jsx");

    root.render(
      <React.StrictMode>
        <AppErrorBoundary>
          <App />
        </AppErrorBoundary>
      </React.StrictMode>,
    );
  } catch (error) {
    console.error("APP_STARTUP_FAILED", error);
    root.render(<StartupScreen failed />);
  }
}

startApplication();
