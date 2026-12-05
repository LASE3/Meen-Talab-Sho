import React, { useEffect, useState } from "react";

const THEME_KEY = "meen-talab-sho.theme";

// Update the page and browser colors together.
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#111b18" : "#19634f");
}

// Let the user switch themes and keep the choice for later visits.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );
  const dark = theme === "dark";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";

  // Keep another open tab in sync with the saved choice.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== THEME_KEY) return;
      const nextTheme =
        event.newValue === "light" || event.newValue === "dark"
          ? event.newValue
          : window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
      applyTheme(nextTheme);
      setTheme(nextTheme);
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Change the theme even if browser storage is unavailable.
  function handleToggle() {
    const nextTheme = dark ? "light" : "dark";
    applyTheme(nextTheme);
    setTheme(nextTheme);
    try {
      localStorage.setItem(THEME_KEY, nextTheme);
    } catch {
      // The current page can still use the selected theme.
    }
  }

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      aria-pressed={dark}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2 M12 20v2 M2 12h2 M20 12h2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
        )}
      </svg>
      <span className="theme-toggle-label">
        {dark ? "Light mode" : "Dark mode"}
      </span>
    </button>
  );
}
