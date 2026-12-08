import React from "react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../services/authService.js";
import PasswordField from "../components/PasswordField.jsx";

// Show the account registration form.
export default function RegisterPage() {
  // Store the form values.
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  // Store field errors and the loading state.
  const [errors, setErrors] = useState({});
  const [isLoading, setIsloading] = useState(false);
  const navigate = useNavigate();

  // Update the field the user changed.
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Check the registration fields before sending.
  const validate = () => {
    const newErrors = {};
    const name = formData.name.trim();
    const email = formData.email.trim();
    if (name.length < 2 || name.length > 60) {
      newErrors.name = "The name should be between 2 and 60 characters long.";
    }
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length < 5 ||
      email.length > 120
    ) {
      newErrors.email =
        "Please enter a valid email address, between 5 and 120 characters long.";
    }
    if (formData.password.length < 8 || formData.password.length > 72) {
      newErrors.password = "Password must be between 8 and 72 characters long.";
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }
    return newErrors;
  };

  // Create the account and open the login page.
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return; // Prevent multiple submissions

    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return; // If there are validation errors, do not proceed

    setIsloading(true);
    // Send the registration data.
    try {
      await registerUser({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });
      navigate("/login", {
        state: { message: "Registration successful! Please log in." },
      });
    } catch (error) {
      // Show friendly field errors.
      const apiError = error.response?.data?.error;
      const fieldErrors = {};

      if (apiError?.fields?.name) {
        fieldErrors.name =
          "The name should be between 2 and 60 characters long.";
      }
      if (apiError?.fields?.email) {
        fieldErrors.email =
          "The email should be a valid email address, between 5 and 120 characters long.";
      }
      if (apiError?.fields?.password) {
        fieldErrors.password =
          "The password should be between 8 and 72 characters long.";
      }
      if (apiError?.code === "EMAIL_EXISTS") {
        fieldErrors.email =
          "This email is already registered. Please use a different email.";
      }

      if (Object.keys(fieldErrors).length === 0) {
        fieldErrors.form = "We couldn't create your account. Please try again.";

        console.error(
          "REGISTER_FAILED",
          apiError?.code ?? error.code ?? "UNKNOWN_ERROR",
        );
      }

      setErrors(fieldErrors);
    } finally {
      setIsloading(false);
    }
  };
  return (
    <section className="auth-layout" aria-labelledby="register-title">
      <aside className="auth-story">
        <span className="auth-story-kicker">THERE’S ROOM FOR EVERYONE.</span>
        <div className="auth-orbit" aria-hidden="true">
          <span className="auth-orbit-inner">
            <svg viewBox="0 0 80 80" fill="none">
              <circle
                cx="40"
                cy="30"
                r="9"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <path
                d="M23 60v-5a17 17 0 0 1 34 0v5M16 26a7 7 0 0 0 0 14M64 26a7 7 0 0 1 0 14M8 58v-4a12 12 0 0 1 10-12M72 58v-4a12 12 0 0 0-10-12"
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
          Your people.
          <br />
          Your favorite food.
        </h2>
        <p className="auth-story-description">
          From office lunch to dinner with friends, make the next group order
          feel effortless.
        </p>
        <ul className="auth-features">
          <li>
            <span>01</span> Start a group or join with a code
          </li>
          <li>
            <span>02</span> Choose your food, your way
          </li>
          <li>
            <span>03</span> Know exactly what you owe
          </li>
        </ul>
      </aside>

      <div className="auth-form-panel">
        <span className="auth-eyebrow">PULL UP A CHAIR</span>
        <h2 className="auth-title" id="register-title">
          Join the table.
        </h2>
        <p className="auth-description">
          Create your account and order something good.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="name">Your name</label>
            <input
              type="text"
              id="name"
              name="name"
              autoComplete="name"
              placeholder="What should we call you?"
              dir="auto"
              value={formData.name}
              onChange={handleChange}
              disabled={isLoading}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              required
            />
            {errors.name && (
              <span
                className="field-error"
                id="register-name-error"
                role="alert"
              >
                {errors.name}
              </span>
            )}
          </div>
          <div className="form-field">
            <label htmlFor="email">Email address</label>
            <input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              dir="ltr"
              value={formData.email}
              onChange={handleChange}
              disabled={isLoading}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? "register-email-error" : undefined
              }
              required
            />
            {errors.email && (
              <span
                className="field-error"
                id="register-email-error"
                role="alert"
              >
                {errors.email}
              </span>
            )}
          </div>
          <div className="form-field">
            <label htmlFor="password">Password</label>
            <PasswordField
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder="Create a password"
              dir="ltr"
              value={formData.password}
              onChange={handleChange}
              disabled={isLoading}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password
                  ? "register-password-error"
                  : "register-password-hint"
              }
              required
            />
            {errors.password ? (
              <span
                className="field-error"
                id="register-password-error"
                role="alert"
              >
                {errors.password}
              </span>
            ) : (
              <small className="field-hint" id="register-password-hint">
                Use 8–72 characters.
              </small>
            )}
          </div>
          <div className="form-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <PasswordField
              id="confirmPassword"
              name="confirmPassword"
              visibilityLabel="confirm password"
              autoComplete="new-password"
              placeholder="Enter your password again"
              dir="ltr"
              value={formData.confirmPassword}
              onChange={handleChange}
              disabled={isLoading}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? "register-confirm-error" : undefined
              }
              required
            />
            {errors.confirmPassword && (
              <span
                className="field-error"
                id="register-confirm-error"
                role="alert"
              >
                {errors.confirmPassword}
              </span>
            )}
          </div>

          {errors.form && (
            <p className="field-error" role="alert">
              {errors.form}
            </p>
          )}
          <button className="button-primary" type="submit" disabled={isLoading}>
            {isLoading ? "Creating your account..." : "Create account"}
            {!isLoading && <span aria-hidden="true">↗</span>}
          </button>
        </form>
        <p className="auth-switch">
          Already have a seat? <Link to="/login">Log in</Link>
        </p>
      </div>
    </section>
  );
}
