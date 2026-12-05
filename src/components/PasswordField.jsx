import React, { useState } from "react";

// Show a password field with an optional visibility toggle.
export default function PasswordField({
  id,
  disabled,
  visibilityLabel = "password",
  className = "",
  ...inputProps
}) {
  const [visible, setVisible] = useState(false);

  // Keep the value while showing or hiding its characters.
  function toggleVisibility() {
    setVisible((current) => !current);
  }

  return (
    <div className="password-field">
      <input
        {...inputProps}
        id={id}
        className={`password-input ${className}`.trim()}
        type={visible ? "text" : "password"}
        disabled={disabled}
      />
      <button
        className="password-toggle"
        type="button"
        onClick={toggleVisibility}
        disabled={disabled}
        aria-label={`${visible ? "Hide" : "Show"} ${visibilityLabel}`}
        aria-pressed={visible}
        aria-controls={id}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {visible ? (
            <>
              <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A11.8 11.8 0 0 1 12 5c6 0 10 7 10 7a19.2 19.2 0 0 1-3.1 3.8M6.1 6.1A20.1 20.1 0 0 0 2 12s4 7 10 7a11.8 11.8 0 0 0 5.1-1.2" />
            </>
          ) : (
            <>
              <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
