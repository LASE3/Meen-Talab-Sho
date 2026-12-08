import React, { useEffect, useRef, useState } from "react";
import useAuth from "../hooks/useAuth.js";
import { reopenGroupOrder } from "../services/ordersService.js";
import { orderMessages } from "../utils/orderFormValidation.js";

// Convert an API date to a local input value.
function toLocalDateTime(value) {
  const date = new Date(value);
  const localTime = date.getTime() - date.getTimezoneOffset() * 60000;
  return new Date(localTime).toISOString().slice(0, 16);
}

// Let the organizer reopen a locked order.
export default function ReopenOrderForm({ order, reloadOrder }) {
  const { invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [values, setValues] = useState(() => ({
    closesAt: "",
    expectedAt: toLocalDateTime(order.expectedAt),
  }));

  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const canReopen = order.isOrganizer && order.status === "Locked";

  // Track whether this form is still displayed.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Check that local updates belong to this form and session.
  function isCurrentPage() {
    return (
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === token
    );
  }

  // Update one date and clear its old error.
  function handleChange(e) {
    if (savingRef.current) return;

    const { name, value } = e.target;

    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  }

  // Validate the new times and request reopening.
  async function handleSubmit(e) {
    e.preventDefault();

    if (savingRef.current || !canReopen || !isCurrentPage()) return;

    const closesAt = Date.parse(values.closesAt);
    const expectedAt = Date.parse(values.expectedAt);
    const nextErrors = {};

    if (!Number.isFinite(closesAt) || closesAt <= Date.now()) {
      nextErrors.closesAt = orderMessages.closesAt;
    }

    if (
      !Number.isFinite(expectedAt) ||
      !Number.isFinite(closesAt) ||
      expectedAt <= closesAt
    ) {
      nextErrors.expectedAt = orderMessages.expectedAt;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    savingRef.current = true;
    setBusy(true);

    try {
      await reopenGroupOrder(
        order.id,
        {
          closesAt: new Date(closesAt).toISOString(),
          expectedAt: new Date(expectedAt).toISOString(),
        },
        token,
      );

      if (sessionStorage.getItem("meen-talab-sho.token") !== token) {
        return;
      }

      reloadOrder();
    } catch (error) {
      if (!isCurrentPage()) return;

      const httpStatus = error.response?.status;
      const code = error.response?.data?.error?.code;

      if (httpStatus === 401) {
        invalidateSession(token);
        return;
      }

      if (
        httpStatus === 403 ||
        httpStatus === 404 ||
        code === "INVALID_TRANSITION"
      ) {
        reloadOrder();
        return;
      }

      if (code === "INVALID_DEADLINE" || code === "VALIDATION_ERROR") {
        setErrors({
          closesAt: orderMessages.closesAt,
          expectedAt: orderMessages.expectedAt,
        });
        return;
      }

      setErrors({
        form: "We couldn't reopen this order. Please try again.",
      });

      console.error(
        "ORDER_REOPEN_FAILED",
        code ?? error.code ?? "UNKNOWN_ERROR",
      );
    } finally {
      savingRef.current = false;

      if (isCurrentPage()) {
        setBusy(false);
      }
    }
  }

  if (!canReopen) return null;
  return (
    <details className="reopen-panel">
      <summary>Reopen this order</summary>
      <form onSubmit={handleSubmit} noValidate>
        <p className="muted">
          Set new times to let your group add or update items again.
        </p>
        <fieldset className="form-grid" disabled={busy}>
          <div className="form-field">
            <label htmlFor="reopen-closesAt">New closing time</label>
            <input
              id="reopen-closesAt"
              name="closesAt"
              type="datetime-local"
              value={values.closesAt}
              onChange={handleChange}
              required
            />

            {errors.closesAt && <p role="alert">{errors.closesAt}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="reopen-expectedAt">Expected pickup time</label>

            <input
              id="reopen-expectedAt"
              name="expectedAt"
              type="datetime-local"
              value={values.expectedAt}
              onChange={handleChange}
              required
            />

            {errors.expectedAt && <p role="alert">{errors.expectedAt}</p>}
          </div>

          {errors.form && (
            <p className="full-width" role="alert">
              {errors.form}
            </p>
          )}

          <div className="form-actions">
            <button className="button-primary" type="submit">
              {busy ? "Reopening..." : "Reopen Order"}
            </button>
          </div>
        </fieldset>
      </form>
    </details>
  );
}
