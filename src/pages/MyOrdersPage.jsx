import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import useAuth from "../hooks/useAuth.js";
import { getOrdersKey, loadMyOrders } from "../store/appDataThunks.js";
import Icon from "../components/Icon.jsx";

const statuses = [
  "Open",
  "Locked",
  "Confirmed",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

// Show the current user's orders with role and status filters.
export default function MyOrderPage() {
  const { user, invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");
  const dispatch = useDispatch();
  const result = useSelector((state) => state.appData.list);
  const listRevision = useSelector((state) => state.appData.listRevision);

  const [roleFilter, setRoleFilter] = useState("all");
  const [statesFilter, setStatusFilter] = useState("");
  const [attempt, setAttempt] = useState(0);

  const key = getOrdersKey({
    role: roleFilter,
    status: statesFilter,
  });

  const loading =
    result?.key !== key ||
    result.status === "idle" ||
    result.status === "loading";

  // Request orders with the current filters.
  useEffect(() => {
    let active = true;

    const request = dispatch(
      loadMyOrders({
        role: roleFilter,
        status: statesFilter,
      }),
    );

    // Handle errors only while this request belongs to the page.
    request.unwrap().catch((error) => {
      if (!active || error?.name === "AbortError") return;

      if (error?.status === 401) {
        invalidateSession(token);
        return;
      }

      if (error?.status !== 403 && error?.code !== "INVALID_FILTER") {
        console.error("ORDERS_LOAD_FAILED", error?.code ?? "UNKNOWN_ERROR");
      }
    });

    // Stop using this rquest after filters change or the page closes.
    return () => {
      active = false;
      request.abort();
    };
  }, [
    dispatch,
    roleFilter,
    statesFilter,
    token,
    invalidateSession,
    attempt,
    listRevision,
  ]);

  // Update the role used to filter orders.
  function handleRoleChange(e) {
    setRoleFilter(e.target.value);
  }

  // Update the selected order status.
  function handleStatusChange(e) {
    setStatusFilter(e.target.value);
  }

  // Request the current list again.
  function reloadOrders() {
    setAttempt((value) => value + 1);
  }

  // Show loading, error , empty results, or the current orders.
  function renderOrders() {
    if (loading) {
      return (
        <p className="loading-state" role="status">
          Getting your orders ready...
        </p>
      );
    }

    if (result.error?.status === 403) {
      return <p>You cannot access this orders list.</p>;
    }

    if (result.error?.code === "INVALID_FILTER") {
      return <p>Choose a valid role and status.</p>;
    }

    if (result.status !== "ready") {
      return (
        <div className="empty-state" role="alert">
          <h3>We couldn't load your orders.</h3>
          <p>Please try again in a moment.</p>

          <button
            className="button-primary"
            type="button"
            onClick={reloadOrders}
          >
            Try again
          </button>
        </div>
      );
    }
    if (result.data.length === 0) {
      return (
        <div className="empty-state">
          <Icon name="bag" size={36} />
          <h3>
            {roleFilter !== "all" || statesFilter !== ""
              ? "No orders in this view"
              : "Your next shared meal starts here"}
          </h3>
          <p>
            {roleFilter !== "all" || statesFilter !== ""
              ? "Try another role or status to find your group."
              : "Create an order for your people, or join a group with its invite code."}
          </p>
          <Link className="button button-primary" to="/orders/new">
            Create an order <Icon name="plus" size={17} />
          </Link>
        </div>
      );
    }
    return (
      <ul className="orders-grid">
        {/* Keep each order separate using its own ID. */}
        {result.data.map((order) => (
          <li key={order.id} className="order-card">
            <div className="card-top">
              <span className="card-icon">
                <Icon name="bag" size={22} />
              </span>
              <span className="status-badge" data-status={order.status}>
                {order.status}
              </span>
            </div>
            <h3 dir="auto">{order.title}</h3>
            <p className="restaurant-name">
              <Icon name="restaurant" size={14} />
              <span dir="auto">{order.restaurantName}</span>
            </p>
            <div className="card-meta">
              <div>
                <small>GROUP MEMBERS</small>
                <strong>
                  {order.memberCount} people · {order.orderingMemberCount}{" "}
                  ordering
                </strong>
              </div>
              <div>
                <small>ORDERS CLOSE</small>
                <strong>
                  <time dateTime={order.closesAt} dir="ltr">
                    {new Date(order.closesAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </strong>
              </div>
            </div>
            <div className="card-footer">
              <span className="role-label">
                {order.isOrganizer ? "Organizer" : "Participant"}
              </span>
              <Link
                className="card-link"
                to={`/orders/${encodeURIComponent(order.id)}`}
              >
                View order <Icon name="arrow" size={16} />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  const visibleOrders =
    !loading && result.status === "ready" ? result.data : [];
  const showCounts = !loading && result.status === "ready";

  return (
    <section className="orders-page">
      <div className="heading-row">
        <div className="page-heading">
          <span className="eyebrow">A SEAT FOR EVERYONE</span>
          <h2>My orders</h2>
          <p>All your group meals, nicely brought together.</p>
        </div>
        <div className="page-actions">
          <Link className="button button-secondary" to="/orders/join">
            <Icon name="join" size={17} />
            Join an order
          </Link>
          <Link className="button button-primary" to="/orders/new">
            <Icon name="plus" size={17} />
            Create order
          </Link>
        </div>
      </div>
      <div className="welcome-banner">
        <div>
          <span className="eyebrow">HELLO, {user?.name}</span>
          <h3>Good food tastes better together.</h3>
          <p>
            Pick a restaurant, invite your people, and let everyone choose their
            favorites.
          </p>
          <Link className="card-link" to="/restaurants">
            Find your next meal <Icon name="arrow" size={17} />
          </Link>
        </div>
        <div className="banner-art" aria-hidden="true">
          <Icon name="restaurant" size={56} />
        </div>
      </div>
      <div className="stats-grid" aria-label="Orders in the current view">
        <div className="stat-card">
          <span className="stat-label">Orders in this view</span>
          <strong className="stat-value">
            {showCounts ? visibleOrders.length : "—"}
          </strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Accepting orders</span>
          <strong className="stat-value">
            {showCounts
              ? visibleOrders.filter((order) => order.status === "Open").length
              : "—"}
          </strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Organized by you</span>
          <strong className="stat-value">
            {showCounts
              ? visibleOrders.filter((order) => order.isOrganizer).length
              : "—"}
          </strong>
        </div>
      </div>
      <div className="section-label">
        <h3>Your group orders</h3>
        {showCounts && (
          <span className="count-pill">{visibleOrders.length}</span>
        )}
      </div>
      <div className="filter-bar">
        <div className="form-field">
          <label htmlFor="orders-role">Your role</label>
          <select
            id="orders-role"
            value={roleFilter}
            onChange={handleRoleChange}
          >
            <option value="all">All my orders</option>
            <option value="organizer">I'm organizing</option>
            <option value="member">I'm participating</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="orders-status">Order status</label>
          <select
            id="orders-status"
            value={statesFilter}
            onChange={handleStatusChange}
          >
            <option value="">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <button type="button" onClick={reloadOrders} disabled={loading}>
          <Icon name="refresh" size={16} />
          Refresh
        </button>
      </div>
      {renderOrders()}
    </section>
  );
}
