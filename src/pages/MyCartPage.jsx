import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { getMyCart } from "../services/ordersService";
import CartContents from "../components/CartContents.jsx";

// Show the signed-in user's cart for the current order.
export default function MyCartPgae() {
  const { order, reloadOrder } = useOutletContext();
  const { user, invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");
  const [result, setResult] = useState();

  const key = JSON.stringify([order.id, user?.id, token]);

  // Load this user's cart for this order.
  useEffect(() => {
    let active = true;

    getMyCart(order.id, token)
      // Save only the current request's cart
      .then((cart) => {
        if (active) {
          setResult({ key, status: "ready", cart });
        }
      })
      // Handle session, access, and loading errors.
      .catch((error) => {
        if (!active) return;

        const httpStatus = error.response?.status;

        if (httpStatus === 401) {
          invalidateSession(token);
          return;
        }

        const problem =
          httpStatus === 403
            ? "forbidden"
            : httpStatus === 404
              ? "notFound"
              : "error";

        setResult({ key, status: problem });

        if (problem === "error") {
          console.error(
            "CART_LOAD_FAILED",
            error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
          );
        }
      });

    // Ignore replies after changing orders or accounts.
    return () => {
      active = false;
    };
  }, [order.id, token, key, invalidateSession]);

  if (result?.key !== key) {
    return <p role="status">Your cart is loading..</p>;
  }

  if (result.status === "forbidden" || result.status === "notFound") {
    return (
      <section>
        <h2>
          {result.status === "forbidden"
            ? "You cannot access this order."
            : " This order was not found."}
        </h2>

        <Link to="/orders">Back to My Orders</Link>
      </section>
    );
  }

  if (result.status !== "ready") {
    return (
      <button type="button" onClick={reloadOrder}>
        Try Again?1
      </button>
    );
  }

  return <CartContents key={key} cart={result.cart} />;
}
