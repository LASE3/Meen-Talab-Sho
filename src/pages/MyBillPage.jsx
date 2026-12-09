import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { getMyBill } from "../services/ordersService.js";
import RequestError from "../components/RequestError.jsx";

// Format an API amount in Jordanian dinars.
function formatMoney(fils) {
  return `${(fils / 1000).toFixed(3)} JOD`;
}

// Show only the current user's items and bill.
export default function MyBillpage() {
  const { order, reloadOrder } = useOutletContext();
  const { user, invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [result, setResult] = useState(null);
  const key = JSON.stringify([order.id, user?.id, token]);

  // Load this user's bill for the current order.
  useEffect(() => {
    let active = true;

    getMyBill(order.id, token)
      .then((bill) => {
        if (active) {
          setResult({ key, status: "ready", bill });
        }
      })
      .catch((error) => {
        if (!active) return;

        const httpStatus = error.response?.status;
        const code = error.response?.data?.error?.code;

        if (httpStatus === 401) {
          invalidateSession(token);
          return;
        }

        const problem =
          httpStatus === 403
            ? "forbidden"
            : httpStatus === 404
              ? "notFound"
              : httpStatus === 409 && code === "ORDER_CANCELLED"
                ? "cancelled"
                : "error";

        setResult({ key, status: problem });

        if (problem === "error") {
          console.error(
            "BILL_LOAD_FAILED",
            code ?? error.code ?? "UNKNOWN_ERROR",
          );
        }
      });
    // Ignore replies after leaving this order or session.
    return () => {
      active = false;
    };
  }, [order.id, token, key, invalidateSession]);

  if (result?.key !== key) {
    return <p role="status">Your bill is loading...</p>;
  }

  if (
    result.status === "forbidden" ||
    result.status === "notFound" ||
    result.status === "cancelled"
  ) {
    const message =
      result.status === "forbidden"
        ? "You cannot access this order's bill."
        : result.status === "notFound"
          ? "This order was not found."
          : "This order is cancelled. No payment is due.";

    return (
      <section>
        <p>{message}</p>
        <Link to="/orders">Back to my Otders</Link>
      </section>
    );
  }

  if (result.status === "error") {
    return (
      <RequestError title="We couldn't load your bill." onRetry={reloadOrder} />
    );
  }

  const bill = result.bill;
  const orderPath = `/orders/${encodeURIComponent(order.id)}`;

  return (
    <section className="billing-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR SHARE, MADE SIMPLE</p>
          <h2>My Bill</h2>
          <p className="muted">
            <bdi dir="auto">{order.title}</bdi>
            {" · "}
            <bdi dir="auto">{bill.name}</bdi>
          </p>
        </div>
        <span className="status-badge" data-status={bill.status}>
          {bill.status}
        </span>
      </div>

      <nav className="page-actions order-page-actions" aria-label="Order pages">
        <Link className="button button-secondary" to={orderPath}>
          Order Details
        </Link>
        <Link className="button button-secondary" to={`${orderPath}/cart`}>
          My Cart
        </Link>
      </nav>

      <p className="notice">
        {bill.isFinal
          ? "Your bill is final. These amounts are fixed."
          : "Estimated bill. Amounts may change until confirmation."}
      </p>

      <div className="details-grid billing-grid">
        <section className="detail-card">
          <div className="card-heading">
            <h3>Your items</h3>
            <button
              className="button-secondary"
              type="button"
              onClick={reloadOrder}
            >
              Refresh bill
            </button>
          </div>
          {bill.items.length === 0 ? (
            <p className="empty-state">
              Your cart is empty. Your total and delivery share are zero.
            </p>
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
                  {/* Show only the saved lines in this user's bill. */}
                  {bill.items.map((item) => (
                    <tr key={item.id}>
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
          <p className="muted bill-explanation">
            Delivery is shared only between members with items, including the
            organizer. Any extra fils go to the earliest joiners; ties use
            member ID.
          </p>
        </section>

        <aside className="bill-card">
          <p className="eyebrow">
            {bill.isFinal ? "FINAL BILL" : "ESTIMATED BILL"}
          </p>
          <h3>Your total</h3>
          <p className="bill-total amount" dir="ltr">
            {formatMoney(bill.totalFils)}
          </p>
          <dl className="detail-list">
            <div>
              <dt>Food subtotal</dt>
              <dd className="amount" dir="ltr">
                {formatMoney(bill.foodTotalFils)}
              </dd>
            </div>
            <div>
              <dt>Delivery share</dt>
              <dd className="amount" dir="ltr">
                {formatMoney(bill.deliveryShareFils)}
              </dd>
            </div>
          </dl>

          <p className="payment-state" data-paid={bill.paid}>
            {bill.totalFils === 0
              ? "No amount due."
              : bill.paid
                ? "Recorded as paid."
                : "No payment recorded yet."}
          </p>

          <p className="muted">Payment status is recorded by the organizer.</p>

          {bill.paid && bill.paidAt && (
            <p className="muted">
              Recorded payment time:{" "}
              <time dateTime={bill.paidAt}>
                {new Date(bill.paidAt).toLocaleString()}
              </time>
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
