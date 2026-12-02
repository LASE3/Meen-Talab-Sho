import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { getOrderMembers } from "../services/ordersService.js";
import JoinCodeCard from "../components/JoinCodeCard.jsx";
import LeaveOrderButton from "../components/LeaveOrderButton.jsx";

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
      <button type="button" onClick={reloadOrder}>
        Try Agian?!
      </button>
    );
  }

  const members = result.members;
  const orderingMemberCount = members.filter(
    (member) => member.hasItems,
  ).length;
  const orderPath = `/orders/${encodeURIComponent(order.id)}`;

  return (
    <section>
      <h2>{order.title}</h2>

      <nav aria-label="Order pages">
        <Link to="/orders">My Orders</Link>
        {" | "}
        <Link to={`${orderPath}/menu`}>Menu</Link>
        {" | "}
        <Link to={`${orderPath}/cart`}>My Cart</Link>
        {" | "}
        <Link to={`${orderPath}/billing`}>Billing</Link>

        {order.isOrganizer && (
          <>
            {" | "}
            <Link to={`${orderPath}/summary`}>Order Summary</Link>
          </>
        )}
      </nav>

      <button type="button" onClick={reloadOrder}>
        Update Order
      </button>

      <LeaveOrderButton />
      
      {order.isOrganizer && order.status === "Open" && (
        <p>
          <Link to={`${orderPath}/edit`}>Edit Orders</Link>
        </p>
      )}

      <p>Restaurant: {order.restaurantName}</p>
      <p>Status: {order.status}</p>
      <p>Your role: {order.isOrganizer ? "Organizer" : "Participant"}</p>
      <p>Puckup Location: {order.pickupLocation}</p>

      <p>
        Closing time:{" "}
        <time dateTime={order.closesAt} dir="ltr">
          {new Date(order.closesAt).toLocaleString()}
        </time>
      </p>

      <p>
        Espected time:{" "}
        <time dateTime={order.expectedAt} dir="ltr">
          {new Date(order.expectedAt).toLocaleString()}
        </time>
      </p>

      <p>Delivery fee: {(order.deliveryFeeFils / 1000).toFixed(3)} JOD</p>
      <p>Note: {order.note || "No note."}</p>

      {order.joinCode && (
        <JoinCodeCard
          key={order.id}
          orderId={order.id}
          joinCode={order.joinCode}
        />
      )}

      <h3>Members ({members.length})</h3>
      <p>Member with items: {orderingMemberCount}</p>

      <ul>
        {/* Show each participant's role and cart activity. */}
        {members.map((member) => (
          <li key={member.userId}>
            <strong>{member.name}</strong>
            {" - "}
            {member.isOrganizer ? "Organizer" : "Participant"}
            {" - "}
            {member.hasItems ? " Has items" : "No items yet"}
          </li>
        ))}
      </ul>
    </section>
  );
}
