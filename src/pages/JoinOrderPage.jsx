import React, { use, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { joinGroupOrder } from "../services/ordersService";
import { api } from "../services/authService";

const codeMessage = "Enter a coode of 6 letters or numbers.";

// Start a fresh from when the account or session change.
export default function JoinOrderPage() {
  const { user } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");
  const fromKey = JSON.stringify([user?.id, token]);

  return <JoinOrderForm key={fromKey} token={token} />;
}

// Join the order and open its details.
function JoinOrderForm({ token }) {
  const { invalidateSession } = useAuth();
  const navigate = useNavigate();

  const [joinCode, setJoinCode] = useState("");
  const [error, setErrros] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  const codeRef = useRef(null);
  const mounntedRef = useRef(false);
  const savingRef = useRef(false);

  // Focus the code field and track whether this form is open.
  useEffect(() => {
    mounntedRef.current = true;
    codeRef.current?.focus();

    return () => {
      mounntedRef.current = false;
    };
  }, []);

  // Update the code and clear the previous error.
  function handleChange(e) {
    if (savingRef.current) return;

    setJoinCode(e.target.value.toUpperCase());
    setErrros("");
  }

  // Validate the code, join the order, and open its page.
  async function handleSubmit(e) {
    e.preventDefault();

    if (savingRef.current) return;

    const code = joinCode.trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setErrros(codeMessage);
      codeRef.current?.focus();
      return;
    }

    const requesToken = token;

    // Ignore replies from a previous form or session.
    const isCurrentRequest = () =>
      mounntedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === requesToken;

    if (!isCurrentRequest()) return;

    savingRef.current = true;
    setIsJoining(true);
    setErrros("");

    try {
      const order = await joinGroupOrder(code, requesToken);

      if (!isCurrentRequest()) return;

      navigate(`/orders/${encodeURIComponent(order.id)}`, {
        replace: true,
      });
    } catch (requestError) {
      if (!isCurrentRequest()) return;

      const httpStatus = requestError.response?.status;
      const apiCode = requestError.response?.data?.error?.code;

      if (httpStatus === 401) {
        invalidateSession(requesToken);
        return;
      }

      if (apiCode === "INVALID_JOIN_CODE") {
        setErrros("No order match this code.");
      } else if (apiCode === "ORDER_NOT_OPEN") {
        setErrros("This order is closed. New members connot join.");
      } else if (apiCode === "VALIDATION_ERROR") {
        setErrros(codeMessage);
      } else if (httpStatus === 403) {
        setErrros("Your account cannot join this order.");
      } else {
        setErrros("We couldn't join the order. Please try again.");

        console.error(
          "ORDER_JOIN_FAILED",
          apiCode ?? requestError.code ?? "UNKNOWN",
        );
      }
    } finally {
      savingRef.current = false;

      if (isCurrentRequest()) {
        setIsJoining(false);
      }
    }
  }

  return (
    <section className="page-panel form-page join-page">
      <div className="page-heading page-heading-with-back">
        <span className="eyebrow">YOUR SEAT IS WAITING</span>
        <h2>Join an Order</h2>
        <Link className="button button-primary page-back-button" to="/orders">
          Back to My Orders
        </Link>
        <p>Have an invite? Enter the six-character code to join your group.</p>
      </div>

      <form className="structured-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="form-grid" disabled={isJoining}>
          <div className="form-field full-width">
            <label htmlFor="join-code">Join code</label>

            <input
              id="join-code"
              ref={codeRef}
              name="joinCode"
              type="text"
              className="join-code-input"
              placeholder="e.g. TEAM01"
              value={joinCode}
              onChange={handleChange}
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "join-error" : undefined}
              required
            />

            {error && (
              <p id="join-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="form-actions full-width">
            <button className="button-primary" type="submit">
              {isJoining ? "Joining..." : "Join Order"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
