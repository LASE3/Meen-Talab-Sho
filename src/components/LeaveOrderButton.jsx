import React, { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { replace, useNavigate, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { leaveGroupOrder } from "../services/ordersService.js";
import { forgetOrder } from "../store/appDataSlice.js";
import { http } from "msw";

// Let a perticipant leave an open order.
export default function LeaveOrderButton() {
  const { order, reloadOrder } = useOutletContext();
  const { invalidateSession } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [busy, setBusy] = useState(false);
  const [requestError, setRequestError] = useState("");
  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const canLeave = !order.isOrganizer && order.status === "Open";

  // Track whether this order page is  still displayed.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Check that the reply belongs to this oage and session.
  function isCurrentPage() {
    return (
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === token
    );
  }

  // Confirm leaving and update the saved order date.
  async function handleLeave() {
    if (savingRef.current || !canLeave || !isCurrentPage()) return;

    if (Date.now() >= Date.parse(order.closesAt)) {
      reloadOrder();
      return;
    }

    if (
      !window.confirm(
        "Leave this order? All items in your cart gor this order will be deletd.",
      )
    ) {
      return;
    }
    setRequestError("");
    savingRef.current = true;
    setBusy(true);

    try {
      await leaveGroupOrder(order.id, token);

      if (sessionStorage.getItem("meen-talab-sho.token") !== token) {
        return;
      }

      const shouldNavigate = mountedRef.current;

      dispatch(forgetOrder(order.id));

      if (shouldNavigate) {
        navigate("/orders", { replace: true });
      }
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
        code === "ORDER_NOT_OPEN" ||
        code === "ORGANIZER_CANNOT_LEAVE"
      ) {
        reloadOrder();
        return;
      }

      setRequestError("We couldn't leave this order. Please try again.");

      console.error(
        "ORDER_LEAVE_FAILED",
        code ?? error.code ?? "UNKNOWN_ERROR",
      );
    } finally {
      savingRef.current = false;

      if (isCurrentPage()) {
        setBusy(false);
      }
    }
  }

  if (!canLeave) return null;

  return (
    <>
      <button
        className="button-danger"
        type="button"
        onClick={handleLeave}
        disabled={busy}
      >
        {busy ? "Leaving..." : "Leave Order"}
      </button>

      {requestError && (
        <p role="alert" style={{ flex: "0 0 100%" }}>
          {requestError}
        </p>
      )}
    </>
  );
}
