import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { getOrderMembers } from "../services/ordersService.js";
import JoinCodeCard from "../components/JoinCodeCard.jsx";
import LeaveOrderButton from "../components/LeaveOrderButton.jsx";
import RequestError from "../components/RequestError.jsx";

// Show one order's details and participants.
export default function OrderDetailPage() {
  const { order, reloadOrder } = useOutletContext();
  const { user, invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");
  const [result, setResult] = useState(null);

  const key = JSON.stringify([order.id, user?.id, token]);

  // Load this order's participants.
  useEffect(() => {
    let active = true;

    getOrderMembers(order.id, token)
      // Save participants for the current request.
      .then((members) => {
        if (active) setResult({ key, status: "ready", members });
      })
      // Handle access errors and failed requests.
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
            "ORDER_MEMBERS_LOAD_FAILED",
            error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
          );
        }
      });

    // Ignore reolies after changing orders or leaving.
    return () => {
      active = false;
    };
  }, [order.id, token, key, invalidateSession]);

  if (result?.key !== key) {
    return <p role="status">Order members are loading...</p>;
  }

  if (result.status === "forbidden" || result.status === "notFound") {
    return (
      <section>
        <h2>
          {result.status === "forbidden"
            ? "You are not a member of this order."
            : "This order was not found"}
        </h2>

        <Link to="/orders">Nack to My Orders</Link>
      </section>
    );
  }

  if (result.status !== "ready") {
    return (
      <RequestError
        title="We couldn't load the order members."
        onRetry={reloadOrder}
      />
    );
  }

  const members = result.members;
  const orderingMemberCount = members.filter(
    (member) => member.hasItems,
  ).length;
  const orderPath = `/orders/${encodeURIComponent(order.id)}`;

  return (
    <section className="order-details-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR GROUP ORDER</p>
          <h2>
            <bdi dir="auto">{order.title}</bdi>
          </h2>
          <p className="muted">Good food, shared with your people.</p>
        </div>
        <span className="status-badge" data-status={order.status}>
          {order.status}
        </span>
      </div>

      <nav className="page-actions order-page-actions" aria-label="Order pages">
        <Link className="button button-secondary" to="/orders">
          All orders
        </Link>
        <Link className="button button-secondary" to={`${orderPath}/menu`}>
          Menu
        </Link>
        <Link className="button button-secondary" to={`${orderPath}/cart`}>
          My Cart
        </Link>
        <Link className="button button-secondary" to={`${orderPath}/billing`}>
          My Bill
        </Link>
        {order.isOrganizer && (
          <Link className="button button-secondary" to={`${orderPath}/summary`}>
            Order Summary
          </Link>
        )}
      </nav>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">People at the table</span>
          <strong className="stat-value">{members.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Members with items</span>
          <strong className="stat-value">{orderingMemberCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Group delivery fee</span>
          <strong className="stat-value amount" dir="ltr">
            {(order.deliveryFeeFils / 1000).toFixed(3)} <small>JOD</small>
          </strong>
        </div>
      </div>

      <div className="details-grid">
        <section className="detail-card">
          <p className="eyebrow">THE PLAN</p>
          <h3>Order details</h3>
          <dl className="detail-list">
            <div>
              <dt>Restaurant</dt>
              <dd>
                <bdi dir="auto">{order.restaurantName}</bdi>
              </dd>
            </div>
            <div>
              <dt>Your role</dt>
              <dd>{order.isOrganizer ? "Organizer" : "Participant"}</dd>
            </div>
            <div>
              <dt>Pickup location</dt>
              <dd>
                <bdi dir="auto">{order.pickupLocation}</bdi>
              </dd>
            </div>
            <div>
              <dt>Closing time</dt>
              <dd>
                <time dateTime={order.closesAt} dir="ltr">
                  {new Date(order.closesAt).toLocaleString()}
                </time>
              </dd>
            </div>
            <div>
              <dt>Expected pickup</dt>
              <dd>
                <time dateTime={order.expectedAt} dir="ltr">
                  {new Date(order.expectedAt).toLocaleString()}
                </time>
              </dd>
            </div>
            <div>
              <dt>Order note</dt>
              <dd>
                <bdi dir="auto">{order.note || "No note."}</bdi>
              </dd>
            </div>
          </dl>
          <div className="page-actions detail-card-actions">
            <button
              className="button-secondary"
              type="button"
              onClick={reloadOrder}
            >
              Refresh order
            </button>
            {order.isOrganizer && order.status === "Open" && (
              <Link
                className="button button-secondary"
                to={`${orderPath}/edit`}
              >
                Edit order
              </Link>
            )}
            <LeaveOrderButton />
          </div>
        </section>

        {order.joinCode && (
          <JoinCodeCard
            key={order.id}
            orderId={order.id}
            joinCode={order.joinCode}
          />
        )}
      </div>

      <section className="detail-card">
        <div className="page-heading">
          <div>
            <p className="eyebrow">THE GROUP</p>
            <h3>Who's ordering?</h3>
          </div>
          <span className="muted">{members.length} members</span>
        </div>
        <ul className="member-list">
          {/* Show each participant's role and cart activity. */}
          {members.map((member) => (
            <li key={member.userId}>
              <span className="member-avatar" aria-hidden="true">
                {member.name.slice(0, 1)}
              </span>
              <div>
                <strong>
                  <bdi dir="auto">{member.name}</bdi>
                </strong>
                <span className="muted">
                  {member.isOrganizer ? "Organizer" : "Participant"}
                </span>
              </div>
              <span className="member-activity" data-active={member.hasItems}>
                {member.hasItems ? "Has items" : "No items yet"}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
