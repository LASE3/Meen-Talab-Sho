import React from "react";

// Show a friendly message and a retrt button.
export default function RequestError({ title, onRetry }) {
  return (
    <section className="empty-state" role="alert">
      <h3>{title}</h3>
      <p>Please try again in a moment.</p>

      <button className="button-primary" type="button" onClick={onRetry}>
        Try again
      </button>
    </section>
  );
}
