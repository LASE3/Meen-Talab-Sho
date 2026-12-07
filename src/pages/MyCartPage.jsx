import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { loadCart } from "../store/appDataThunks.js";
import CartContents from "../components/CartContents.jsx";
import RequestError from "../components/RequestError.jsx";

// Show the current user's cart from Redux.
export default function MyCartPage() {
  const { order, reloadOrder } = useOutletContext();
  const { invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const dispatch = useDispatch();
  const result = useSelector((state) => state.appData.cartsByOrderId[order.id]);

  const [completed, setCompleted] = useState(false);

  // Load a fresh cart whenever this page opens.
  useEffect(() => {
    let active = true;
    const request = dispatch(loadCart(order.id));

    request
      .unwrap()
      .then(() => {
        if (active) setCompleted(true);
      })
      .catch((error) => {
        if (!active || error?.name === "AbortError") return;

        if (error?.status === 401) {
          invalidateSession(token);
          return;
        }

        setCompleted(true);

        if (error?.status !== 403 && error?.status !== 404) {
          console.error("CART_LOAD_FAILED", error?.code ?? "UNKNOWN_ERROR");
        }
      });

    // Ignore replies after leaving this cart.
    return () => {
      active = false;
      request.abort();
    };
  }, [dispatch, order.id, token, invalidateSession]);

  if (
    !completed ||
    !result ||
    result.status === "idle" ||
    result.status === "loading"
  ) {
    return <p role="status">Your cart is loading...</p>;
  }

  if (result.error?.status === 403 || result.error?.status === 404) {
    return (
      <section>
        <h2>
          {result.error.status === 403
            ? "You cannot access this order."
            : "This order was not found."}
        </h2>

        <Link to="/orders">Back to My Orders</Link>
      </section>
    );
  }

  if (result.status !== "ready") {
    return (
      <RequestError title="We couldn't load your cart." onRetry={reloadOrder} />
    );
  }

  return <CartContents cart={result.data} />;
}
