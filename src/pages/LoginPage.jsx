import React, { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import PasswordField from "../components/PasswordField.jsx";

// Show the login form and handle login.
export default function LoginPage() {
  const { state } = useLocation();
  const from = state?.from;

  const destination =
    typeof from === "string" &&
    /^\/(?:orders|restaurants|admin)(?:\/|[?#]|$)/.test(from)
      ? from
      : "/orders";

  const { status, login, retrySessionCheck } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update the field the user changed.
  function handleChange(e) {
    const { name, value } = e.target;
    // Keep the other field values.
    setFormData((previoes) => ({
      ...previoes,
      [name]: value,
    }));
  }

  // Check the fields, then try to log in.
  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    // Read the visible fields, including values filled by the browser.
    const fields = new FormData(e.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    const newErrors = {};

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Enter a valid Email.";
    }

    if (!password) {
      newErrors.password = "Enter a password.";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setIsSubmitting(true);

    try {
      await login({
        email: email.toLowerCase(),
        password,
      });
    } catch (error) {
      const apiError = error.response?.data?.error;

      if (apiError?.code === "INVALID_CREDENTIALS") {
        setErrors({
          password: "Invalid Email or password",
        });
      } else {
        setErrors({
          form: "We couldn't log you in. Please try again.",
        });
        console.error(
          "LOGIN_FAILED",
          apiError?.code ?? error.code ?? "UNKNOWN_ERROR",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (status === "checking") {
    return (
      <p className="loading-state" role="status">
        Getting your table ready...
      </p>
    );
  }

  if (status === "error") {
    return (
      <section className="empty-state">
        <h2>Let’s try that again</h2>
        <p>Check your connection, then continue to your account.</p>
        <button
          className="button-primary"
          type="button"
          onClick={retrySessionCheck}
        >
          Try again
        </button>
      </section>
    );
  }

  if (status === "authenticated") {
    return <Navigate to={destination} replace />;
  }

  return (
    <section className="auth-layout" aria-labelledby="login-title">
      <aside className="auth-story">
        <span className="auth-story-kicker">GOOD FOOD. GOOD COMPANY.</span>
        <div className="auth-orbit" aria-hidden="true">
          <span className="auth-orbit-inner">
            <svg viewBox="0 0 80 80" fill="none">
              <circle
                cx="40"
                cy="40"
                r="22"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <circle
                cx="40"
                cy="40"
                r="15"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M8 18v14c0 5 8 5 8 0V18M12 18v44M69 18c-6 8-7 18 0 22v22M69 18v22"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="auth-orbit-dot auth-orbit-dot-one" />
          <span className="auth-orbit-dot auth-orbit-dot-two" />
          <span className="auth-orbit-dot auth-orbit-dot-three" />
        </div>
        <h2 className="auth-story-title">
          A better way
          <br />
          to order together.
        </h2>
        <p className="auth-story-description">
          Bring everyone’s favorites to one table. We’ll help you keep the
          details in order.
        </p>
        <ul className="auth-features">
          <li>
            <span>01</span> Pick a restaurant together
          </li>
          <li>
            <span>02</span> Keep everyone’s order separate
          </li>
          <li>
            <span>03</span> Split delivery fairly
          </li>
        </ul>
      </aside>

      <div className="auth-form-panel">
        <span className="auth-eyebrow">YOUR NEXT MEAL STARTS HERE</span>
        <h2 className="auth-title" id="login-title">
          Welcome back.
        </h2>
        <p className="auth-description">Log in to see what’s on the table.</p>

        {state?.message && (
          <p className="auth-notice" role="status">
            {state.message}
          </p>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              dir="ltr"
              value={formData.email}
              onChange={handleChange}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              required
            />
            {errors.email && (
              <p className="field-error" id="login-email-error" role="alert">
                {errors.email}
              </p>
            )}
          </div>
          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <PasswordField
              id="login-password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              dir="ltr"
              value={formData.password}
              onChange={handleChange}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
              }
              required
            />
            {errors.password && (
              <p className="field-error" id="login-password-error" role="alert">
                {errors.password}
              </p>
            )}
          </div>

          {errors.form && (
            <p className="field-error" role="alert">
              {errors.form}
            </p>
          )}

          <button
            className="button-primary"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Logging in..." : "Log in"}
            {!isSubmitting && <span aria-hidden="true">↗</span>}
          </button>
        </form>
        <p className="auth-switch">
          New to the table? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </section>
  );
}
