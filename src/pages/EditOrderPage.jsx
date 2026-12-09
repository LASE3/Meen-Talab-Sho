import React, { useEffect, useReducer, useRef } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { updateGroupOrder } from "../services/ordersService.js";
import { orderFormReducer } from "../reducers/orderFormReducer.js";
import {
  validateOrderForm,
  getOrderFieldErrors,
} from "../utils/orderFormValidation.js";
import RequestError from "../components/RequestError.jsx";

const fields = [
  { name: "title", label: "Title", type: "text" },
  { name: "closesAt", label: "Closing time", type: "datetime-local" },
  { name: "expectedAt", label: "Expected pickup time", type: "datetime-local" },
  {
    name: "pickupLocation",
    label: "Pickup location",
    type: "text",
  },
  { name: "deliveryFee", label: "Delivery Fee (JOD)", type: "number" },
];

// Convert an API date to the browser's local input time.
function toLocalDateTime(value) {
  const date = new Date(value);
  const localTime = date.getTime() - date.getTimezoneOffset() * 60000;
  return new Date(localTime).toISOString().slice(0, -1);
}

// Convert on API to the browser's order values.
function createEditState(order) {
  return {
    values: {
      restaurantId: order.restaurantId,
      title: order.title,
      closesAt: toLocalDateTime(order.closesAt),
      expectedAt: toLocalDateTime(order.expectedAt),
      pickupLocation: order.pickupLocation,
      deliveryFee: (order.deliveryFeeFils / 1000).toFixed(3),
      note: order.note,
    },
    errors: {},
    submitting: false,
  };
}

// Start an edit form for this order and account
export default function EditOrderPage() {
  const { order, reloadOrder } = useOutletContext();
  const { user } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");
  const formKey = JSON.stringify([order.id, user?.id, token]);

  if (order.status !== "Open") {
    return (
      <section>
        <h2>This order is no longer open. Editing is unvailable.</h2>
        <Link to={`/orders/${encodeURIComponent(order.id)}`}>
          Back to Order Details
        </Link>
      </section>
    );
  }

  return (
    <EditOrderForm
      key={formKey}
      order={order}
      token={token}
      reloadOrder={reloadOrder}
    />
  );
}

// Edit the fields and save the changes.
function EditOrderForm({ order, token, reloadOrder }) {
  const { invalidateSession } = useAuth();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(
    orderFormReducer,
    order,
    createEditState,
  );

  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  // Track whether this form still open.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Update one field and clear its old error.
  function handleChange(e) {
    dispatch({
      type: "CHANGE_FIELD",
      field: e.target.name,
      value: e.target.value,
    });
  }

  // Validate and save this order's editable fields.
  async function handleSubmit(e) {
    e.preventDefault();
    if (savingRef.current) return;
    if (Date.now() >= Date.parse(order.closesAt)) {
      reloadOrder();
      return;
    }

    const { errors, payload } = validateOrderForm(state.values);

    dispatch({ type: "SET_ERRORS", errors });
    if (Object.keys(errors).length > 0) return;

    // Ignore replies belonging to an old form or account.
    const isCurrentRequest = () =>
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === token;

    if (!isCurrentRequest()) return;

    savingRef.current = true;
    dispatch({ type: "SET_SUBMITTING", value: true });

    try {
      await updateGroupOrder(order.id, payload, token);

      if (!isCurrentRequest()) return;

      navigate(`/orders/${encodeURIComponent(order.id)}`, {
        replace: true,
      });

      reloadOrder();
    } catch (error) {
      if (!isCurrentRequest()) return;

      const httpStatus = error.response?.status;
      const apiCode = error.response?.data?.error?.code;

      if (httpStatus === 401) {
        invalidateSession(token);
        return;
      }

      if (
        httpStatus === 403 ||
        httpStatus === 404 ||
        apiCode === "ORDER_NOT_OPEN"
      ) {
        reloadOrder();
        return;
      }

      const fieldErrors = getOrderFieldErrors(error);
      if (Object.keys(fieldErrors).length === 0) {
        fieldErrors.form =
          "We couldn't save your order changes. Please try again.";

        console.error(
          "ORDER_UPDATE_FAILED",
          apiCode ?? error.code ?? "UNKNOWN_ERROR",
        );
      }

      dispatch({
        type: "SET_ERRORS",
        errors: fieldErrors,
      });
    } finally {
      savingRef.current = false;

      if (isCurrentRequest()) {
        dispatch({ type: "SET_SUBMITTING", value: false });
      }
    }
  }

  return (
    <section className="page-panel form-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">MAKE IT YOURS</span>
          <h2>Edit Order</h2>
          <p>Update the plan for your order from {order.restaurantName}.</p>
        </div>
      </div>

      <div className="toolbar">
        <Link to={`/orders/${encodeURIComponent(order.id)}`}>
          Back to Order Details
        </Link>
      </div>

      <form className="structured-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="form-grid" disabled={state.submitting}>
          {/* Show the editable text, dat, and fee fields */}
          {fields.map((field) => (
            <div className="form-field" key={field.name}>
              <label htmlFor={`edit-${field.name}`}>{field.label}</label>

              <input
                id={`edit-${field.name}`}
                name={field.name}
                type={field.type}
                dir={field.type === "text" ? "auto" : "ltr"}
                value={state.values[field.name]}
                onChange={handleChange}
                step={field.type === "text" ? undefined : "0.001"}
                min={field.name === "deliveryFee" ? "0" : undefined}
                max={field.name === "deliveryFee" ? "100" : undefined}
                required
              />

              {state.errors[field.name] && (
                <p role="alert">{state.errors[field.name]}</p>
              )}
            </div>
          ))}

          {state.errors.form && (
            <p className="full-width" role="alert">
              {state.errors.form}
            </p>
          )}

          <div className="form-field full-width">
            <label htmlFor="edit-note">Note (optional)</label>

            <textarea
              id="edit-note"
              name="note"
              dir="auto"
              value={state.values.note}
              onChange={handleChange}
            />

            {state.errors.note && <p role="alert">{state.errors.note}</p>}
          </div>

          <div className="form-actions full-width">
            <button className="button-primary" type="submit">
              {state.submitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
