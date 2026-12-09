import React, { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { updateMemberPayment } from "../services/ordersService.js";

const TOKEN_KEY = "meen-talab-sho.token";

// Format an API amount in Jordanian dinars.
function formatMoney(fils) {
  return `${(fils / 1000).toFixed(3)} JOD`;
}

// Show member bills and record full payments after confirmation.
export default function MemberPaymentTable({ summary }) {
  const { order, reloadOrder } = useOutletContext();
  const { invalidateSession } = useAuth();
  const token = sessionStorage.getItem(TOKEN_KEY);

  const [busyUser, setBusyUser] = useState(null);
  const [requestError, setRequestError] = useState("");
  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const busy = busyUser !== null;
  const canRecord =
    order.isOrganizer && summary.isFinal && summary.status !== "Cancelled";

  // Track wether this table is still displayed.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Check that local updates belong to this table and session.
  function isCurrentPage() {
    return mountedRef.current && sessionStorage.getItem(TOKEN_KEY) === token;
  }

  // Record the full amount or undo an incorrect payment record.
  async function handlePayment(bill) {
    if (
      savingRef.current ||
      !canRecord ||
      bill.totalFils <= 0 ||
      !isCurrentPage()
    ) {
      return;
    }

    const paid = !bill.paid;
    const message = paid
      ? `Record full payment of ${formatMoney(bill.totalFils)} received from ${bill.name}?`
      : `Undo the payment record for ${bill.name}? Their full amount will return to the remaining total.`;

    if (!window.confirm(message)) return;
    setRequestError("");

    savingRef.current = true;
    setBusyUser(bill.userId);

    try {
      await updateMemberPayment(order.id, bill.userId, paid, token);

      if (sessionStorage.getItem(TOKEN_KEY) !== token) return;

      reloadOrder();
    } catch (error) {
      const httpStatus = error.response?.status;
      const code = error.response?.data?.error?.code;

      if (httpStatus === 401) {
        invalidateSession(token);
        return;
      }

      if (!isCurrentPage()) return;

      if (
        httpStatus === 403 ||
        httpStatus === 404 ||
        code === "NOT_CONFIRMED" ||
        code === "EMPTY_BILL"
      ) {
        reloadOrder();
        return;
      }

      setRequestError(
        "We couldn't update the payment record. Please try again.",
      );

      console.error(
        "PAYMENT_RECORD_FAILED",
        code ?? error.code ?? "UNKNOWN_ERROR",
      );
    } finally {
      savingRef.current = false;

      if (isCurrentPage()) {
        setBusyUser(null);
      }
    }
  }

  if (!order.isOrganizer) return null;

  return (
    <section className="payments-panel">
      <p className="eyebrow">KEEP TRACK TOGETHER</p>
      <h3>Member Bills</h3>

      {!summary.isFinal && summary.status !== "Cancelled" && (
        <p className="muted">
          Payment can be recorded after the order is confirmed.
        </p>
      )}

      {canRecord && (
        <p className="muted">
          Record payment after receiving the full amount outside this app.
          Partial payments are not supported.
        </p>
      )}

      {requestError && <p role="alert">{requestError}</p>}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Member</th>
              <th scope="col">Food</th>
              <th scope="col">Delivery share</th>
              <th scope="col">Total</th>

              {canRecord && (
                <>
                  <th scope="col">Payment record</th>
                  <th scope="col">Recorded time</th>
                  <th scope="col">Action</th>
                </>
              )}
            </tr>
          </thead>

          <tbody>
            {/* Keep each payment connected to the member's user ID. */}
            {summary.bills.map((bill) => (
              <tr key={bill.userId}>
                <td>
                  <bdi dir="auto">{bill.name}</bdi>
                </td>
                <td dir="ltr">{formatMoney(bill.foodTotalFils)}</td>
                <td dir="ltr">{formatMoney(bill.deliveryShareFils)}</td>
                <td dir="ltr">{formatMoney(bill.totalFils)}</td>

                {canRecord && (
                  <>
                    <td>
                      {bill.totalFils === 0
                        ? "No amount due."
                        : bill.paid
                          ? "Recorded as paid."
                          : "No payment recorded"}
                    </td>

                    <td>
                      {bill.paid && bill.paidAt ? (
                        <time dateTime={bill.paidAt}>
                          {new Date(bill.paidAt).toLocaleString()}
                        </time>
                      ) : (
                        "-"
                      )}
                    </td>

                    <td>
                      {bill.totalFils > 0 ? (
                        <button
                          className={
                            bill.paid ? "button-secondary" : "button-primary"
                          }
                          type="button"
                          disabled={busy}
                          onClick={() => handlePayment(bill)}
                        >
                          {busyUser === bill.userId
                            ? "Saving..."
                            : bill.paid
                              ? "Undo Payment"
                              : "Record Full Payment"}
                        </button>
                      ) : (
                        "-"
                      )}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canRecord && (
        <div className="payment-totals">
          <p>
            Recorded paid:{" "}
            <strong className="amount" dir="ltr">
              {formatMoney(summary.paidTotalFils)}
            </strong>
          </p>
          <p>
            Remaining:{" "}
            <strong className="amount" dir="ltr">
              {formatMoney(summary.unpaidTotalFils)}
            </strong>
          </p>
        </div>
      )}
    </section>
  );
}
