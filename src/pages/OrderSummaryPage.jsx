import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { getOrderSummary } from "../services/ordersService.js";
import ConfirmOrderPanel from "../components/ConfirmOrderPanel.jsx";

// Format an API amount in Jordanian dinars.
function formatMoney(fils) {
  return `${(fils / 1000).toFixed(3)} JOD`;
}

// Show the organizer's grouped items and member bills.
export default function OrderSummaryPage() {
  const { order, reloadOrder } = useOutletContext();
  const { user, invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [result, setResult] = useState(null);
  const key = JSON.stringify([order.id, user?.id, token]);

  // Load the summary for this order and session.
  useEffect(() => {
    let active = true;

    getOrderSummary(order.id, token)
      .then((summary) => {
        if (active) {
          setResult({ key, status: "ready", summary });
        }
      })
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
            "ORDER_SUMMARY_LOAD_FAILED",
            error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
          );
        }
      });

    // Ignore replies after leavinf this order or session
    return () => {
      active = false;
    };
  }, [order.id, token, key, invalidateSession]);

  if (result?.key !== key) {
    return <p role="status">Order summary is lloading...</p>;
  }

  if (result.status === "forbidden" || result.status === "notFound") {
    return (
      <section>
        <h2>
          {result.status === "forbidden"
            ? "Only this order's organizer can view it's summary."
            : "This order was not found."}
        </h2>

        <Link to="/orders">Back to My Orders</Link>
      </section>
    );
  }

  if (result.status !== "ready") {
    return (
      <button type="button" onClick={reloadOrder}>
        Try Again?!
      </button>
    );
  }

  const summary = result.summary;

  return (
    <section>
      <h2>Order Summary: {order.title}</h2>

      <Link to={`/orders/${encodeURIComponent(order.id)}`}>
        Back to Order Details
      </Link>

      <button type="button" onClick={reloadOrder}>
        Update Summary
      </button>

      <p>Status: {summary.status}</p>

      {summary.status === "Cancelled" ? (
        <p>This order is cancelled. No payment is due.</p>
      ) : (
        <p>
          {summary.isFinal
            ? "Final amounts."
            : "Estimated amounts until confirmation."}
        </p>
      )}

      <p>Members: {summary.participantCount}</p>
      <p>Members with items: {summary.orderingMemberCount}</p>

      <h3>Restaurant Items</h3>

      {summary.items.length === 0 ? (
        <p>This order has no itmes yet.</p>
      ) : (
        <table border="1">
          <thead>
            <tr>
              <th scope="col">Profuct</th>
              <th scope="col">Preparation note</th>
              <th scope="col">Quantity</th>
              <th scope="col">Unit price</th>
              <th scope="col">Line total</th>
            </tr>
          </thead>

          <tbody>
            {/* Keep different notes as separate grouped lines. */}
            {summary.items.map((item) => (
              <tr key={JSON.stringify([item.productId, item.note])}>
                <td>{item.name}</td>
                <td>{item.note || "No note."}</td>
                <td>{item.quantity}</td>
                <td dir="ltr">{formatMoney(item.unitPriceFils)}</td>
                <td dir="ltr">{formatMoney(item.lineTotalFils)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Member Bills</h3>
      <table border="1">
        <thead>
          <tr>
            <th scope="col">Member</th>
            <th scope="col">Food</th>
            <th scope="col">Delivery share</th>
            <th scope="col">Total</th>
          </tr>
        </thead>

        <tbody>
          {/* Use each member's amounts returned by the API. */}
          {summary.bills.map((bill) => (
            <tr key={bill.userId}>
              <td>{bill.name}</td>
              <td dir="ltr">{formatMoney(bill.foodTotalFils)}</td>
              <td dir="ltr">{formatMoney(bill.deliveryShareFils)}</td>
              <td dir="ltr">{formatMoney(bill.totalFils)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p>Food total: {formatMoney(summary.foodTotalFils)}</p>
      <p>Delivery: {formatMoney(summary.deliveryFeeFils)}</p>
      <p>Displayed total: {formatMoney(summary.totalFils)}</p>

      <ConfirmOrderPanel summary={summary} />
    </section>
  );
}
