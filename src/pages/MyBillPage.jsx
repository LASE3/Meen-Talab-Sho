import React, { act, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { getMyBill } from "../services/ordersService.js";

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

  if (result.status !== "ready") {
    return (
      <button type="button" onClick={reloadOrder}>
        Try Again
      </button>
    );
  }

  const bill = result.bill;
  const orderPath = `/orders/${encodeURIComponent(order.id)}`;

  return (
    <section>
      <h2>My Bill: {order.title}</h2>
      <p>Member: {bill.name}</p>
      <p>Status: {bill.status}</p>

      <nav>
        <Link to={orderPath}>Order Details</Link>
        {" | "}
        <Link to={`${orderPath}/cart`}>My Cart</Link>
      </nav>

      <button type="button" onClick={reloadOrder}>
        Update Bill
      </button>

      <p>
        {bill.isFinal
          ? "Final bill. These amounts are fixed."
          : "Estimated bill. Amounts may change until confirmation."}
      </p>

      <p>
        Delivery is shared only between members with items, including the
        organizer. Any extra fils go to the earliest joiners; ties use member
        ID.
      </p>

      {bill.items.length === 0 ? (
        <p>Your cart is empty. Your total and delivery share are zero.</p>
      ) : (
        <table border="1">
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

      <p>Food total: {formatMoney(bill.foodTotalFils)}</p>
      <p>Your delivery share: {formatMoney(bill.deliveryShareFils)}</p>
      <p>Your total: {formatMoney(bill.totalFils)}</p>

      <p>
        Payment record:{" "}
        {bill.totalFils === 0
          ? "No amount due."
          : bill.paid
            ? "Recorded as paid."
            : "No payment recorded yet."}
      </p>

      <p>Payment status is recorded by the organizer.</p>

      {bill.paid && bill.paidAt && (
        <p>
          Recorded payment time:{" "}
          <time dateTime={bill.paidAt}>
            {new Date(bill.paidAt).toLocaleString()}
          </time>
        </p>
      )}
    </section>
  );
}
