import React, { useEffect, useRef, useState } from "react";
import useAuth from "../hooks/useAuth";
import { lockGroupOrder } from "../services/ordersService.js";
import { handleRequest } from "msw";

// Let the organizer Lock an open order.
export default function LockOrderButton({ order, reloadOrder }) {
  const { invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [busy, setBusy] = useState(false);
  const [requestError, setRequestError] = useState("");
  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const canLock = order.isOrganizer && order.status === "Open";

  // Track wether this button is still displayed.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Check that local updates belong to tbis page and session.
  function isCurrentPage() {
    return (
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === token
    );
  }

  // Confirm locking and refresh the order after success.
  async function handleLock() {
    if (savingRef.current || !canLock || !isCurrentPage()) return;

    if (Date.now() >= Date.parse(order.closesAt)) {
      reloadOrder();
      return;
    }

    if (
      !window.confirm(
        "Lock this order now? Joining, leaving, and cart changes will be paused.",
      )
    ) {
      return;
    }

    setRequestError("");
    savingRef.current = true;
    setBusy(true);

    try {
      await lockGroupOrder(order.id, token);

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
        code === "ORDER_NOT_OPEN"
      ) {
        reloadOrder();
        return;
      }
      setRequestError("We couldn't lock this order. Please try again.");

      console.error("ORDER_LOCK_FAILED", code ?? error.code ?? "UNKNOWN_ERROR");
    } finally {
      savingRef.current = false;

      if (isCurrentPage()) {
        setBusy(false);
      }
    }
  }

  if (!canLock) return null;

  return (
    <>
      <button
        className="button-secondary lock-order-button"
        type="button"
        onClick={handleLock}
        disabled={busy}
      >
        {busy ? "Locking..." : "Lock Order"}
      </button>

      {requestError && <p role="alert">{requestError}</p>}
    </>
  );
}
