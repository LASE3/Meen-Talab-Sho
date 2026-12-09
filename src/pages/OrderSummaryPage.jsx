import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { getOrderSummary } from "../services/ordersService.js";
import ConfirmOrderPanel from "../components/ConfirmOrderPanel.jsx";
import MemberPaymentsTable from "../components/MemberPaymentsTable.jsx";
import RequestError from "../components/RequestError.jsx";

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

  if (result.status === "error") {
    return (
      <RequestError
        title="We couldn't load the order summary."
        onRetry={reloadOrder}
      />
    );
  }

  const summary = result.summary;

  return (
    <section className="order-summary-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">THE WHOLE TABLE</p>
          <h2>Order Summary</h2>
          <p className="muted">
            <bdi dir="auto">{order.title}</bdi>
          </p>
        </div>
        <span className="status-badge" data-status={summary.status}>
          {summary.status}
        </span>
      </div>

      <nav
        className="page-actions order-page-actions"
        aria-label="Summary actions"
      >
        <Link
          className="button button-secondary"
          to={`/orders/${encodeURIComponent(order.id)}`}
        >
          Back to order details
        </Link>
        <button
          className="button button-secondary"
          type="button"
          onClick={reloadOrder}
        >
          Refresh summary
        </button>
      </nav>

      {summary.status === "Cancelled" ? (
        <p className="notice">This order is cancelled. No payment is due.</p>
      ) : (
        <p className="notice">
          {summary.isFinal
            ? "Final amounts."
            : "Estimated amounts until confirmation."}
        </p>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Group members</span>
          <strong className="stat-value">{summary.participantCount}</strong>
          <span className="muted">
            {summary.orderingMemberCount} with items
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Food subtotal</span>
          <strong className="stat-value amount" dir="ltr">
            {formatMoney(summary.foodTotalFils)}
          </strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Delivery fee</span>
          <strong className="stat-value amount" dir="ltr">
            {formatMoney(summary.deliveryFeeFils)}
          </strong>
        </div>
        <div className="stat-card stat-card-accent">
          <span className="stat-label">
            {summary.isFinal ? "Final total" : "Estimated total"}
          </span>
          <strong className="stat-value amount" dir="ltr">
            {formatMoney(summary.totalFils)}
          </strong>
        </div>
      </div>

      <section className="detail-card">
        <p className="eyebrow">READY FOR THE RESTAURANT</p>
        <h3>Grouped items</h3>

        {summary.items.length === 0 ? (
          <p className="empty-state">This order has no items yet.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Product</th>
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
                    <td>
                      <bdi dir="auto">{item.name}</bdi>
                    </td>

                    <td>
                      <bdi dir="auto">{item.note || "No note."}</bdi>
                    </td>
                    <td>{item.quantity}</td>
                    <td dir="ltr">{formatMoney(item.unitPriceFils)}</td>
                    <td dir="ltr">{formatMoney(item.lineTotalFils)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="detail-card">
        <MemberPaymentsTable summary={summary} />
      </section>

      <ConfirmOrderPanel summary={summary} />
    </section>
  );
}
