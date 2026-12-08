import React, { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { confirmGroupOrder } from "../services/ordersService.js";

// Confirm the prganizer's external restaurant order.
export default function ConfirmOrderPanel({ summary }) {
  const { order, reloadOrder } = useOutletContext();
  const { invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [requestError, setRequestError] = useState("");
  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const canConfirm =
    order.isOrganizer && summary.status === "Locked" && !summary.isFinal;

  const hasItems = summary.items.length > 0;

  // Tracl wether this panel is still displayed.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Check that local updates belong to this page and session.
  function isCurrentPage() {
    return (
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === token
    );
  }

  // Confrim the external order and reload the fixed bill.
  async function handleConfirm() {
    if (savingRef.current || !canConfirm || !hasItems || !isCurrentPage()) {
      return;
    }

    if (
      !window.confirm(
        "Have you sent this order to the restaurant outside this app? Confirming will freeze the bill. This app does not contact the restaurant.",
      )
    ) {
      return;
    }

    savingRef.current = true;
    setBusy(true);
    setProblem("");
    setRequestError("");

    try {
      await confirmGroupOrder(order.id, token);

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
        code === "INVALID_TRANSITION" ||
        code === "EMPTY_ORDER"
      ) {
        reloadOrder();
        return;
      }

      if (code === "PRODUCT_UNAVAILABLE" || code === "RESTAURANT_CLOSED") {
        setProblem(code);
        return;
      }

      setRequestError("We couldn't confirm this order. Please try again.");

      console.error(
        "ORDER_CONFIRM_FAILED",
        code ?? error.code ?? "UNKNOWN_ERROR",
      );
    } finally {
      savingRef.current = false;

      if (isCurrentPage()) {
        setBusy(false);
      }
    }
  }

  if (!order.isOrganizer || summary.status === "Cancelled") return null;

  if (summary.isFinal) {
    return (
      <p className="notice">
        The bill is final. Confirmation records an order sent to the restaurant
        outside this app.
      </p>
    );
  }

  if (summary.status !== "Locked") {
    return <p className="notice">Lock this order before confirmation.</p>;
  }

  return (
    <section className="detail-card confirmation-panel">
      <p className="eyebrow">READY TO PLACE THE ORDER?</p>
      <h3>Confirm Order</h3>

      <p className="notice">
        After sending the order to the restaurant outside this app, confirm it
        here to freeze the bill. This app does not send orders to restaurants.
      </p>

      {!hasItems && (
        <p className="notice">
          This order is empty. Reopen it with a new deadline so participants can
          add items, then lock it again.
        </p>
      )}

      {problem && (
        <div className="notice" role="alert">
          <p>
            {problem === "PRODUCT_UNAVAILABLE"
              ? "One or more products are no longer available."
              : "The restaurant is currently closed."}
          </p>

          <p>
            Carts cannot be edited while Locked. The organizer cannot remove
            another member's items.
          </p>

          <ul>
            <li>Wait for the restaurant or products to become available.</li>
            <li>
              Reopen with a new deadline so the item owner can remove the
              unavailable item, then lock and confirm again.
            </li>
            <li>Cancel the order if you decide not to proceed.</li>
          </ul>
        </div>
      )}

      {requestError && <p role="alert">{requestError}</p>}

      <button
        className="button-primary"
        type="button"
        onClick={handleConfirm}
        disabled={busy || !hasItems}
      >
        {busy ? "Confirming..." : "Confirm External Order"}
      </button>
    </section>
  );
}
