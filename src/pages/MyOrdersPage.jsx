import React, { use, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { getMyOrders } from "../services/ordersService.js";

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

  const [roleFilter, setRoleFilter] = useState("all");
  const [statesFilter, setStatusFilter] = useState("");
  const [attemt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  const key = JSON.stringify([
    user?.id,
    token,
    roleFilter,
    statesFilter,
    attemt,
  ]);

  // Load the order for the current account and fillters.
  useEffect(() => {
    let active = true;

    getMyOrders(token, {
      role: roleFilter,
      status: statesFilter,
    })
      // Keep only the current request's results.
      .then((orders) => {
        if (active) {
          setResult({ key, status: "ready", orders });
        }
      })
      // Handle session expiry and failed requests.
      .catch((error) => {
        if (!active) return;

        const httpStatus = error.response?.status;
        const apiCode = error.response?.data?.error?.code;

        if (httpStatus === 401) {
          invalidateSession(token);
          return;
        }

        const problem =
          httpStatus === 403
            ? "forbidden"
            : apiCode === "INVALID_FILTER"
              ? "invalidFilters"
              : "error";

        setResult({ key, status: problem });

        if (problem === "error") {
          console.error(
            "ORDERS_LOAD_FAILED",
            apiCode ?? error.code ?? "UNKNOWN_ERROR",
          );
        }
      });

    // Ignore replies from older filters or sessions,
    return () => {
      active = false;
    };
  }, [token, roleFilter, statesFilter, key, invalidateSession]);

  // Update the role used to filter orders.
  function habdleRoleChnage(e) {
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
    if (result?.key !== key) {
      return <p role="status">Orders are loading..</p>;
    }

    if (result.status === "forbidden") {
      return <p>You cannot access this orders list.</p>;
    }

    if (result.status === "invalidFilters") {
      return <p>Choose a valid role and status.</p>;
    }

    if (result.status !== "ready") {
      return (
        <button type="button" onClick={reloadOrders}>
          Try Again!?
        </button>
      );
    }

    if (result.orders.length === 0) {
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
        {result.orders.map((order) => (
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

        <select id="orders-role" value={roleFilter} onChange={habdleRoleChnage}>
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

      <button
        type="button"
        onClick={reloadOrders}
        disabled={result?.key !== key}
      >
        Update Orders!
      </button>

      {renderOrders()}
    </section>
  );
}
