import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import useAuth from "../hooks/useAuth.js";
import { getOrdersKey, loadMyOrders } from "../store/appDataThunks.js";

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
      return <p role="status">Orders are loading...</p>;
    }

    if (result.error?.status === 403) {
      return <p>You cannot access this orders list.</p>;
    }

    if (result.error?.code === "INVALID_FILTER") {
      return <p>Choose a valid role and status.</p>;
    }

    if (result.status !== "ready") {
      return (
        <button type="button" onClick={reloadOrders}>
          Try Again!?
        </button>
      );
    }

    if (result.data.length === 0) {
      return (
        <p>
          {roleFilter !== "all" || statesFilter !== ""
            ? "No orders match these filters."
            : "You have no orders yet."}
        </p>
      );
    }
    return (
      <ul>
        {/* Keep each order separate using its own ID. */}
        {result.data.map((order) => (
          <li key={order.id}>
            <h3>{order.title}</h3>
            <p>Restaurant: {order.restaurantName}</p>
            <p>Status: {order.status}</p>

            <p>
              Closing time:{" "}
              <time dateTime={order.closesAt} dir="ltr">
                {new Date(order.closesAt).toLocaleString()}
              </time>
            </p>

            <p>Your role: {order.isOrganizer ? "Organizer" : "Participany"}</p>

            <p>Members: {order.memberCount}</p>
            <p>Members with items: {order.orderingMemberCount}</p>

            <Link to={`/orders/${encodeURIComponent(order.id)}`}>
              View Details
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section>
      <h2>My Orders</h2>

      <div>
        <label htmlFor="orders-role">My roles</label>

        <select id="orders-role" value={roleFilter} onChange={handleRoleChange}>
          <option value="all">All My Orders</option>
          <option value="organizer">I Organizer</option>
          <option value="member">I Participate in</option>
        </select>
      </div>

      <div>
        <label htmlFor="orders-status">Status</label>

        <select
          id="orders-status"
          value={statesFilter}
          onChange={handleStatusChange}
        >
          <option value="">All statuses</option>

          {/* Use the exact status names accepted by the API. */}
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <button type="button" onClick={reloadOrders} disabled={loading}>
        Update Orders!
      </button>

      {renderOrders()}
    </section>
  );
}
