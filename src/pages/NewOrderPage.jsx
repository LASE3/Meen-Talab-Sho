import React, { isValidElement, use, useEffect, useReducer, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import {
  getRestaurant,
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
} from "../utils/orderFromValidation.js";


const fields = [
  { name: "title", label: "Title", type: "text" },
  { name: "closesAt", label: "Closing time", type: "datetime-local" },
  {
    name: "exprctedAt",
    label: "Expecter pickup time",
    type: "datetime-local",
  },
  { name: "pickupLocation", label: "Pickup location", type: "text" },
  {
    name: "deliveryFee", label: "Delivery fee (JOD)", type: "number"
  },
];

// Start a new form when the account or selected link changes.
export default function NewOrderPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");
  const intialRestaurantId = searchParams("restaurantId") ?? "";

  const formKey = JSON.stringify([
    user?.id,
    token,
    intialRestaurantId,
  ]);

  return (
    <NewOrderPage
      key={formKey}
      intialRestaurantId={intialRestaurantId}
      token={token}
    />
  );
}

// Collect the order fields and submit the new order.
function NewOrderForm({ intialRestaurantId, token }) {
  const { intialRestaurantId } = useAuth();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(
    orderFormReducer,
    intialRestaurantId,
    createInitialOrderState,
  );

  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const key = JSON.stringify([token, attempt]);


  // Track whether this from is still open.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Load the restaurant for the selection field.
  useEffect(() => {
    let active = true;

    getRestaurant(token)
      // Keep the current restaurant list
      .then((restaurants) => {
        if (active) {
          setResult({ key, status: "ready", restaurants })
        }
      })
      // Handel access errors and allow retry.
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

  // Update one from field.
  function handleChange(e) {
    dispatch({
      type: " CHANGE_FIELD",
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
      restaurantId: intialRestaurantId,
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

    //  Check that this reply still berlongs to the current form.
    const isCurrentRequest = () =>
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === requestToken;

    if (!isCurrentRequest()) return;

    savingRef.current = true;
    dispatch({ type: "SET_SUBMITTING", value: true })

    try {
      const items = await getRestaurantMenu(
        payload.restaurantId,
        requestToken,
      );

      if (!isCurrentRequest()) return;

      if (!items.some((item) => item.available)) {
        dispatch({
          type: "SER_ERRORS",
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


      const fielderrors = getOrderFieldErrors(error);

      dispatch({
        type: "SET_ERRORS",
        errors: fielderrors,
      });

      if (Object.keys(fielderrors).length === 0) {
        console.error(
          "ORDER_CREATE_FAILED",
          error.response?.data?.error?.code ?? errod.code ?? "UNKNOWN_ERROR",
        );
      }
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
      <button type="button" onClick={reloadRestaurants}>
        Try Again?!
      </button>
    );
  }

  const restaurants = result.restaurants;

  const selectedId = restaurants.some(
    (restaurant) => restaurant.id === state.values.restaurantId,
  )
    ? state.values.restaurantId : "";

  return (
    <section>
      <h2>New Group Order</h2>

      <Link to="/restaurants">Back to Restaurants</Link>

      <button
        type="button"
        onClick={reloadRestaurants}
        disabled={state.submitting}
      >
        Update Restaurants
      </button>

      {restaurants.length === 0 ? (
        <p>No restaurants yet.</p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <fieldset disabled={state.submitting}>
            <div>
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
              <div key={field.name}>
                <label htmlFor={`order-${field.name}`}>
                  {field.label}
                </label>

                <input
                  id={`order-${field.name}`}
                  name={field.name}
                  type={field.type}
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

            <div>
              <label htmlFor="order-note">Note (optional)</label>

              <textarea
                id="order-note"
                name="note"
                value={state.values.note}
                onChange={handleChange}
              />

              {state.errors.note && (
                <p role="alert">{state.errors.note}</p>
              )}
            </div>

            {state.errors.form && (
              <p role="alert">{state.errors.form}</p>
            )}

            <button type="submit">
              {state.submitting ? "Creating..." : "Create Order"}
            </button>

            <button type="button" onClick={handleReset}>
              Reset
            </button>
          </fieldset>
        </form>
      )}
    </section>
  );

}