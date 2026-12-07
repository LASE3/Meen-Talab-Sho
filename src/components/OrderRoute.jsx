import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Outlet, useParams } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { loadGroupOrder } from "../store/appDataThunks.js";
import useOrderDeadline from "../hooks/useOrderDeadline.js";
import LockOrderButton from "./LockOrderButton.jsx";
import ReopenOrderForm from "./ReopenOrderForm.jsx";
import OrderStatusActions from "./OrderStatusActions.jsx";
import RequestError from "./RequestError.jsx";

// Start a new membership check when the order or session changes.
export default function OrderRoute() {
  const { orderId } = useParams();
  const { user } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");
  const key = JSON.stringify([orderId, user?.id, token]);

  return <OrderLoader key={key} orderId={orderId} token={token} />;
}

// Read the order from Redux after checking access.
function OrderLoader({ orderId, token }) {
  const { invalidateSession } = useAuth();
  const dispatch = useDispatch();

  const result = useSelector((state) => state.appData.ordersById[orderId]);

  const [attempt, setAttempt] = useState(0);
  const [completedAttempt, setCompletedAttempt] = useState(null);

  // Reload the order and its child pages/
  const reloadOrder = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  const checkedOrder =
    completedAttempt === attempt && result?.status === "ready"
      ? result.data
      : null;

  const secondsLeft = useOrderDeadline(checkedOrder, reloadOrder);

  // Load fresh data before showing the order's pages.
  useEffect(() => {
    let active = true;
    const request = dispatch(loadGroupOrder(orderId));

    request
      .unwrap()
      .then(() => {
        if (active) setCompletedAttempt(attempt);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;

        if (error?.status === 401) {
          invalidateSession(token);
          return;
        }

        setCompletedAttempt(attempt);

        if (error?.status !== 403 && error?.status !== 404) {
          console.error("ORDER_CHECK_FAILED", error?.code ?? "UNKNOWN_ERROR");
        }
      });

    // Ignore this check after leaving or reloading the order.
    return () => {
      active = false;
      request.abort();
    };
  }, [dispatch, orderId, token, attempt, invalidateSession]);

  if (
    completedAttempt !== attempt ||
    !result ||
    result.status === "idle" ||
    result.status === "loading"
  ) {
    return <p role="status">The order is loading...</p>;
  }

  if (result.error?.status === 403 || result.error?.status === 404) {
    return (
      <section>
        <h2>
          {result.error.status === 403
            ? "You are not a member of this order."
            : "The order was not found."}
        </h2>

        <Link to="/orders">Back To My Orders</Link>
      </section>
    );
  }

  if (result.status !== "ready") {
    return (
      <RequestError
        title="We couldn't load this order."
        onRetry={reloadOrder}
      />
    );
  }

  return (
    <>
      {secondsLeft !== null && (
        <p role="timer">
          {secondsLeft > 0
            ? `Timer left: ${Math.floor(secondsLeft / 60)}m ${secondsLeft % 60}s`
            : "Ordering time has ended."}
        </p>
      )}

      <OrderStatusActions order={result.data} reloadOrder={reloadOrder} />

      <LockOrderButton order={result.data} reloadOrder={reloadOrder} />

      <ReopenOrderForm order={result.data} reloadOrder={reloadOrder} />

      <Outlet context={{ order: result.data, reloadOrder }} />
    </>
  );
}
