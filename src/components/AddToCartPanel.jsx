import React, { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { addCartItem } from "../services/ordersService.js";
import { useSelector } from "react-redux";
import { selectCartQuantity } from "../store/appDataSlice.js";

// Show the current cart and add one product at a time.
export default function AddToCartPanel({
  restaurant,
  items,
  cart,
  onBusyChange,
}) {
  const { order, reloadOrder } = useOutletContext();
  const cartQuantity = useSelector((state) =>
    selectCartQuantity(state, order.id),
  );
  const { invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [values, setValues] = useState({
    productId: "",
    quantity: "1",
    note: "",
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const orderOpen = order.status === "Open" && cart.status === "Open";
  const hasProducts = items.some((item) => item.available);
  const canAdd = orderOpen && restaurant.isOpen && hasProducts;

  // Track whether this cart panel is still open.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Update a field and clear its previous error.
  function handleChange(e) {
    if (savingRef.current) return;

    const { name, value } = e.target;

    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  }

  // Validate the selection and add it ti this order's cart.
  async function handleSubmit(e) {
    e.preventDefault();
    if (savingRef.current || !canAdd) return;

    if (Date.now() >= Date.parse(order.closesAt)) {
      reloadOrder();
      return;
    }

    const quantity = Number(values.quantity);
    const note = values.note.trim();
    const product = items.find((item) => item.id === values.productId);
    const nextErrors = {};

    if (!product?.available || product.restaurantId !== order.restaurantId) {
      nextErrors.productId = "Choose an available product from this menu.";
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      nextErrors.quantity = "Quantity must be a whole number from 1 to 10.";
    }

    if (note.length > 200) {
      nextErrors.note = "Note must not exceed 200 characters.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // Ignore replies belonging to an old panel or account.
    const isCurrentRquest = () =>
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === token;

    if (!isCurrentRquest()) return;

    savingRef.current = true;
    setSubmitting(true);
    onBusyChange(true);

    try {
      await addCartItem(
        order.id,
        { productId: product.id, quantity, note },
        token,
      );

      if (!isCurrentRquest()) return;
      reloadOrder();
    } catch (error) {
      if (!isCurrentRquest()) return;

      const httpStatus = error.response?.status;
      const apiError = error.response?.data?.error;
      const apiCode = apiError?.code;

      if (httpStatus === 401) {
        invalidateSession(token);
        return;
      }

      if (
        httpStatus === 403 ||
        httpStatus === 404 ||
        apiCode === "ORDER_NOT_OPEN" ||
        apiCode === "RESTAURANT_CLOSED"
      ) {
        reloadOrder();
        return;
      }

      if (apiCode === "INVALID_QUANTITY") {
        setErrors({
          quantity:
            "Use 1 to 10. The combined quantity for the same product and note connot exceed 10.",
        });
      } else if (
        apiCode === "PRODUCT_UNAVAILABLE" ||
        apiCode === "INVALID_PRODUCT"
      ) {
        setErrors({
          productId: "This product cannot be added now, Update the list.",
        });
      } else if (apiCode === "VALIDATION_ERROR" && apiError.fields?.note) {
        setErrors({ note: "Note must not exceed 200 characters." });
      } else {
        setErrors({
          form: "We couldn't update your cart. Please try again.",
        });
        console.error(
          "CART_ADD_FAILED",
          apiCode ?? error.code ?? "UNKNOWN_ERROR",
        );
      }
    } finally {
      savingRef.current = false;

      if (isCurrentRquest()) {
        setSubmitting(false);
        onBusyChange(false);
      }
    }
  }

  return (
    <section className="detail-card add-cart-panel">
      <div className="page-heading">
        <div>
          <p className="eyebrow">MAKE IT YOURS</p>
          <h3>Add to your order</h3>
          <p>Pick your meal and leave the kitchen a note.</p>
        </div>
        <span className="status-badge">{cartQuantity} in your cart</span>
      </div>

      {cart.items.length === 0 ? (
        <p className="notice">
          Your cart is empty. Your next favourite is on the menu.
        </p>
      ) : (
        <ul className="mini-cart-list">
          {/* Show the saved cart lines returned by the API. */}
          {cart.items.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <p>{item.note || "No preparation note"}</p>
              </div>
              <span className="status-badge">× {item.quantity}</span>
            </li>
          ))}
        </ul>
      )}

      {!orderOpen ? (
        <p className="notice">This order is closed. You cannot add items.</p>
      ) : !restaurant.isOpen ? (
        <p className="notice">
          This restaurant is closed. You cannot add items.
        </p>
      ) : !hasProducts ? (
        <p className="notice">No products are available right now.</p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <fieldset className="form-grid" disabled={submitting}>
            <div className="form-field">
              <label htmlFor="cart-product">Your meal</label>

              <select
                id="cart-product"
                name="productId"
                value={values.productId}
                onChange={handleChange}
                aria-invalid={Boolean(errors.productId)}
                required
              >
                <option value="">Choose a product</option>

                {/* Keep unavailable products visible without selecting them. */}
                {items.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    disabled={!item.available}
                  >
                    {item.name}
                    {item.available ? "" : "(Unavailable)"}
                  </option>
                ))}
              </select>

              {errors.productId && <p role="alert">{errors.productId}</p>}
            </div>

            <div className="form-field">
              <label htmlFor="cart-quantity">Quantity</label>

              <input
                id="cart-quantity"
                name="quantity"
                type="number"
                min="1"
                max="10"
                step="1"
                value={values.quantity}
                onChange={handleChange}
                aria-invalid={Boolean(errors.quantity)}
                required
              />

              {errors.quantity && <p role="alert">{errors.quantity}</p>}
            </div>

            <div className="form-field form-field-wide">
              <label htmlFor="cart-note">Preparation note (optional)</label>

              <textarea
                id="cart-note"
                dir="auto"
                name="note"
                value={values.note}
                onChange={handleChange}
                maxLength={200}
                placeholder="For example: no pickles, please"
                aria-invalid={Boolean(errors.note)}
              />

              {errors.note && <p role="alert">{errors.note}</p>}
            </div>

            {errors.form && (
              <p className="form-field-wide" role="alert">
                {errors.form}
              </p>
            )}

            <div className="page-actions form-field-wide">
              <button type="submit">
                {submitting ? "Adding..." : "Add to my cart"}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}
