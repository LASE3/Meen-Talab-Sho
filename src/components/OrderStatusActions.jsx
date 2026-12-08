import React, { useEffect, useRef, useState } from "react";
import useAuth from "../hooks/useAuth.js";
import { updateOrdersStatus } from "../services/ordersService.js";

// Define the next action for each supported status.
const nextActions = {
  Open: { status: "Cancelled", label: "Cancel Order" },
  Locked: { status: "Cancelled", label: "Cancel Order" },
  Confirmed: {
    status: "Out for Delivery",
    label: "Mark Out for Delivery",
  },
  "Out for Delivery": {
    status: "Delivered",
    label: "Mark Delivered",
  },
};

// Show the order status and its organizer's next action.
export default function OrderStatusActions({ order, reloadOrder }) {
  const { invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [busy, setBusy] = useState(false);
  const [requestError, setRequestError] = useState("");
  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const action = nextActions[order.status];
  const canUpdate = order.isOrganizer && Boolean(action);

  // Track wether this component it still displayed.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Chcek that local  updates belong to this page and session.
  function isCurrentPage() {
    return (
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === token
    );
  }
  // Apply the allowed status change and reload the order.
  async function handleUpdate() {
    if (savingRef.current || !canUpdate || !isCurrentPage()) return;

    if (
      action.status === "Cancelled" &&
      !window.confirm(
        "Cancel this order? It will remain in your history. No payment will be due, and the order can no longer be edited.",
      )
    ) {
      return;
    }
    setRequestError("");
    savingRef.current = true;
    setBusy(true);

    try {
      await updateOrdersStatus(order.id, action.status, token);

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
      setRequestError("We couldn't change the order status. Please try again.");

      console.error(
        "ORDER_STATUS_CHANGE_FAILED",
        code ?? error.code ?? "UNKNOWN_ERROR",
      );
    } finally {
      savingRef.current = false;

      if (isCurrentPage()) {
        setBusy(false);
      }
    }
  }

  return (
    <section className="order-status-bar" aria-label="Order status">
      <p>
        Order status:{" "}
        <span className="status-badge" data-status={order.status}>
          {order.status}
        </span>
      </p>

      {order.status === "Cancelled" && (
        <p className="notice">
          This order is cancelled and stays in your history. Editing is
          unavailable, and no payment is due.
        </p>
      )}

      {order.status === "Delivered" && (
        <p className="notice">
          Delivery does not mark bills as paid. Payment records are managed
          separately by the organizer.
        </p>
      )}

      {canUpdate && (
        <button
          className={
            action.status === "Cancelled" ? "button-danger" : "button-primary"
          }
          type="button"
          onClick={handleUpdate}
          disabled={busy}
        >
          {busy ? "Updating..." : action.label}
        </button>
      )}

      {requestError && (
        <p role="alert" style={{ flex: "0 0 100%" }}>
          {requestError}
        </p>
      )}
    </section>
  );
}
