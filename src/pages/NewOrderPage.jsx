import React, { useEffect, useReducer, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import {
  getRestaurants,
  getRestaurantMenu,
} from "../services/restaurantsService";
import { createGroupOrder } from "../services/ordersService";
import {
  createInitialOrderState,
  orderFormReducer,
} from "../reducers/orderFormReducer";
import {
  validateOrderForm,
  getOrderFieldErrors,
  orderMessages,
} from "../utils/orderFormValidation.js";
import RequestError from "../components/RequestError.jsx";

const fields = [
  { name: "title", label: "Title", type: "text" },
  { name: "closesAt", label: "Closing time", type: "datetime-local" },
  {
    name: "expectedAt",
    label: "Expected pickup time",
    type: "datetime-local",
  },
  { name: "pickupLocation", label: "Pickup location", type: "text" },
  {
    name: "deliveryFee",
    label: "Delivery fee (JOD)",
    type: "number",
  },
];

// Start a new form when the account or selected link changes.
export default function NewOrderPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");
  const initialRestaurantId = searchParams.get("restaurantId") ?? "";

  const formKey = JSON.stringify([user?.id, token, initialRestaurantId]);

  return (
    <NewOrderForm
      key={formKey}
      initialRestaurantId={initialRestaurantId}
      token={token}
    />
  );
}

// Collect the order fields and submit the new order.
function NewOrderForm({ initialRestaurantId, token }) {
  const { invalidateSession } = useAuth();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(
    orderFormReducer,
    initialRestaurantId,
    createInitialOrderState,
  );

  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const key = JSON.stringify([token, attempt]);

  // Track whether this form is still open.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Load the restaurants for the selection field.
  useEffect(() => {
    let active = true;

    getRestaurants(token)
      // Keep the current restaurants list.
      .then((restaurants) => {
        if (active) {
          setResult({ key, status: "ready", restaurants });
        }
      })
      // Handle access errors and allow retry.
      .catch((error) => {
        if (!active) return;

        if (error.response?.status === 401) {
          invalidateSession(token);
          return;
        }

        setResult({
          key,
          status: error.response?.status === 403 ? "forbidden" : "error",
        });
        if (error.response?.status !== 403) {
          console.error(
            "RESTAURANT_LOAD_FAILED",
            error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
          );
        }
      });

    // Ignore replies after retrying or leaving the form.
    return () => {
      active = false;
    };
  }, [token, key, invalidateSession]);

  // Update one form field.
  function handleChange(e) {
    dispatch({
      type: "CHANGE_FIELD",
      field: e.target.name,
      value: e.target.value,
    });
  }

  // Reload the available restaurant information.
  function reloadRestaurants() {
    setAttempt((value) => value + 1);
  }

  // Reset the field while keeping the link's restaurant choice.
  function handleReset() {
    if (savingRef.current) return;

    dispatch({
      type: "RESET",
      restaurantId: initialRestaurantId,
    });
  }

  // Validate the fields, check the menu, and create the order.
  async function handleSubmit(e) {
    e.preventDefault();

    if (savingRef.current) return;

    const { errors, payload } = validateOrderForm(
      state.values,
      result.restaurants,
    );

    dispatch({ type: "SET_ERRORS", errors });

    if (Object.keys(errors).length > 0) return;

    const requestToken = token;

    // Check that this reply still belongs to the current form.
    const isCurrentRequest = () =>
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === requestToken;

    if (!isCurrentRequest()) return;

    savingRef.current = true;
    dispatch({ type: "SET_SUBMITTING", value: true });

    try {
      const items = await getRestaurantMenu(payload.restaurantId, requestToken);

      if (!isCurrentRequest()) return;

      if (!items.some((item) => item.available)) {
        dispatch({
          type: "SET_ERRORS",
          errors: {
            restaurantId: orderMessages.restaurantId,
          },
        });
        return;
      }

      const order = await createGroupOrder(payload, requestToken);

      if (!isCurrentRequest()) return;

      navigate(`/orders/${encodeURIComponent(order.id)}`, {
        replace: true,
      });
    } catch (error) {
      if (!isCurrentRequest()) return;

      if (error.response?.status === 401) {
        invalidateSession(requestToken);
        return;
      }

      const fieldErrors = getOrderFieldErrors(error);

      if (Object.keys(fieldErrors).length === 0) {
        fieldErrors.form =
          "We couldn't complete your request. Please try again";

        console.error(
          "ORDER_CREATE_FAILED",
          error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
        );
      }

      dispatch({
        type: "SET_ERRORS",
        errors: fieldErrors,
      });
    } finally {
      savingRef.current = false;

      if (mountedRef.current) {
        dispatch({ type: "SET_SUBMITTING", value: false });
      }
    }
  }

  if (result?.key !== key) {
    return <p role="status">Restaurants are loading..</p>;
  }

  if (result.status === "forbidden") {
    return <p>You cannot access the restaurants list.</p>;
  }

  if (result.status === "error") {
    return (
      <RequestError
        title="We couldn't load the restaurants."
        onRetry={reloadRestaurants}
      />
    );
  }

  const restaurants = result.restaurants;

  const selectedId = restaurants.some(
    (restaurant) => restaurant.id === state.values.restaurantId,
  )
    ? state.values.restaurantId
    : "";

  return (
    <section className="page-panel form-page">
      <div className="page-heading page-heading-with-back">
        <span className="eyebrow">BRING EVERYONE TOGETHER</span>
        <h2>New Group Order</h2>
        <Link
          className="button button-primary page-back-button"
          to="/restaurants"
        >
          Back to Restaurants
        </Link>
        <p>Choose a restaurant, set the details, and invite your people.</p>
      </div>

      <button
        className="page-refresh-button"
        type="button"
        onClick={reloadRestaurants}
        disabled={state.submitting}
      >
        Update Restaurants
      </button>

      {restaurants.length === 0 ? (
        <p>No restaurants yet.</p>
      ) : (
        <form className="structured-form" onSubmit={handleSubmit} noValidate>
          <fieldset className="form-grid" disabled={state.submitting}>
            <div className="form-field">
              <label htmlFor="order-restaurant">Restaurant</label>

              <select
                id="order-restaurant"
                name="restaurantId"
                value={selectedId}
                onChange={handleChange}
                required
              >
                <option value="">Choose a restaurant</option>

                {/* Keep closed restaurants visible without allowing selection. */}
                {restaurants.map((restaurant) => (
                  <option
                    key={restaurant.id}
                    value={restaurant.id}
                    disabled={!restaurant.isOpen}
                  >
                    {restaurant.name}
                    {restaurant.isOpen ? "" : " (Closed)"}
                  </option>
                ))}
              </select>

              {state.errors.restaurantId && (
                <p role="alert">{state.errors.restaurantId}</p>
              )}
            </div>

            {/* Show the text, date, and fee fields. */}
            {fields.map((field) => (
              <div className="form-field" key={field.name}>
                <label htmlFor={`order-${field.name}`}>{field.label}</label>

                <input
                  id={`order-${field.name}`}
                  name={field.name}
                  type={field.type}
                  dir={field.type === "text" ? "auto" : "ltr"}
                  value={state.values[field.name]}
                  onChange={handleChange}
                  step={field.name === "deliveryFee" ? "0.001" : undefined}
                  min={field.name === "deliveryFee" ? "0" : undefined}
                  max={field.name === "deliveryFee" ? "100" : undefined}
                  required
                />

                {state.errors[field.name] && (
                  <p role="alert">{state.errors[field.name]}</p>
                )}
              </div>
            ))}

            <div className="form-field full-width">
              <label htmlFor="order-note">Note (optional)</label>

              <textarea
                id="order-note"
                name="note"
                dir="auto"
                value={state.values.note}
                onChange={handleChange}
              />

              {state.errors.note && <p role="alert">{state.errors.note}</p>}
            </div>

            {state.errors.form && (
              <p className="full-width" role="alert">
                {state.errors.form}
              </p>
            )}

            <div className="form-actions full-width">
              <button className="button-primary" type="submit">
                {state.submitting ? "Creating..." : "Create Order"}
              </button>

              <button type="button" onClick={handleReset}>
                Reset
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}
