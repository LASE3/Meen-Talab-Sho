import React, { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { updateCartItem, deleteCartItem } from "../services/ordersService.js";
import { useSelector } from "react-redux";
import { selectCartQuantity } from "../store/appDataSlice.js";

// Show saved cart lines and manage one change at a time.
export default function CartContents({ cart }) {
  const { order, reloadOrder } = useOutletContext();
  const cartQuantity = useSelector((state) =>
    selectCartQuantity(state, order.id),
  );
  const { invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [editing, setEditing] = useState(null);
  const [values, setValues] = useState({ quantity: "1", note: "" });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const mountedRef = useRef(false);
  const savingRef = useRef(false);

  const canChange = order.status === "Open" && cart.status === "Open";
  const orderPath = `/orders/${encodeURIComponent(order.id)}`;

  // Track wether this cart is still displayed.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Check that this reply belongs to the current cart and account.
  function isCurrentPanel() {
    return (
      mountedRef.current &&
      sessionStorage.getItem("meen-talab-sho.token") === token
    );
  }

  // Reload the cart when no change is being seved.
  function handleRefresh() {
    if (!savingRef.current && isCurrentPanel()) {
      reloadOrder();
    }
  }

  // Fill the editor with one saved cart line.
  function startedit(item) {
    if (savingRef.current || !canChange || !isCurrentPanel()) return;

    setEditing(item);
    setValues({ quantity: String(item.quantity), note: item.note });
    setErrors({});
    setNotice("");
  }

  // Close the editor withour saving.
  function cancelEdit() {
    if (savingRef.current) return;

    setEditing(null);
    setErrors({});
    setNotice("");
  }

  // Update one editor field and clear its old error.
  function handleChange(e) {
    if (savingRef.current) return;

    const { name, value } = e.target;

    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  }

  // Svae one change and reload the cart after success.
  async function runMutation(action) {
    if (savingRef.current || !canChange || !isCurrentPanel()) return;

    if (Date.now() >= Date.parse(order.closesAt)) {
      reloadOrder();
      return;
    }

    // Clear the previous request message.
    setErrors((current) => ({ ...current, form: "" }));

    savingRef.current = true;
    setBusy(true);

    try {
      await action();

      if (!isCurrentPanel()) return;

      reloadOrder();
    } catch (error) {
      if (!isCurrentPanel()) return;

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
        apiCode === "ORDER_NOT_OPEN"
      ) {
        reloadOrder();
        return;
      }

      if (apiCode === "PRODUCT_UNAVAILABLE") {
        setNotice(
          "This product is no longer available. You can still delete this item while the order is open.",
        );
      } else if (apiCode === "RESTAURANT_CLOSED") {
        setNotice(
          "This restaurant is no longer accepting orders. You can still delete this item while the order is open.",
        );
      } else if (apiCode === "INVALID_QUANTITY") {
        setErrors({
          quantity:
            "Use 1 to 10. The combined quantity for the same product and note connot exceed 10.",
        });
      } else if (apiCode === "VALIDATION_ERROR" && apiError.fields?.note) {
        setErrors({ note: "Note must not exceed 200 characters." });
      } else {
        setErrors({
          form: "We couldn't update your cart. Please try again.",
        });

        console.error(
          "CART_CHANGE_FAILED",
          apiCode ?? error.code ?? "UNKNOWN_ERROR",
        );
      }
    } finally {
      savingRef.current = false;

      if (isCurrentPanel()) {
        setBusy(false);
      }
    }
  }

  // Validate the editor and upadte the selected cart line.
  async function handleSave(e) {
    e.preventDefault();

    if (
      savingRef.current ||
      !editing ||
      notice ||
      !canChange ||
      !isCurrentPanel()
    )
      return;

    const quantity = Number(values.quantity);
    const note = values.note.trim();
    const nextErrors = {};

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      nextErrors.quantity =
        "Use 1 to 10. The combined quantity for the same product and note connot exceed 10.";
    }

    if (note.length > 200) {
      nextErrors.note = "Note must not exceed 200 characters.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    await runMutation(() =>
      updateCartItem(order.id, editing.id, { quantity, note }, token),
    );
  }

  // Confirm deletion and remove the selected cart line.
  async function handleDelete(item) {
    if (savingRef.current || !canChange || !isCurrentPanel()) return;

    if (!window.confirm(`Delete "${item.name}" from your cart?`)) return;

    await runMutation(() => deleteCartItem(order.id, item.id, token));
  }

  return (
    <section className="cart-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR PICKS, YOUR WAY</p>
          <h2>My cart</h2>
          <p>
            <bdi dir="auto">{order.title}</bdi>
          </p>
        </div>
        <span className="status-badge" data-status={cart.status}>
          {cart.status}
        </span>
      </div>

      <nav className="page-actions" aria-label="Cart actions">
        <Link className="button secondary" to={orderPath}>
          Order details
        </Link>
        <Link className="button" to={`${orderPath}/menu`}>
          Browse menu
        </Link>
        <button
          className="secondary"
          type="button"
          onClick={handleRefresh}
          disabled={busy}
        >
          Refresh cart
        </button>
      </nav>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Items in your cart</span>
          <strong className="stat-value">{cartQuantity}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Food subtotal</span>
          <strong className="stat-value" dir="ltr">
            {(cart.foodTotalFils / 1000).toFixed(3)} <small>JOD</small>
          </strong>
        </div>
      </div>
      {cart.items.length > 0 && (
        <p className="muted">Cart lines: {cart.items.length}</p>
      )}
      {!canChange && (
        <p className="notice">This order is closed. The cart is read-only.</p>
      )}

      {notice && (
        <p className="notice" role="alert">
          {notice}
        </p>
      )}

      {errors.form && (
        <p className="form-field-wide" role="alert">
          {errors.form}
        </p>
      )}

      {cart.items.length === 0 ? (
        <div className="empty-state detail-card">
          <h3>A good meal starts here.</h3>
          <p>Your cart is empty. Browse the menu to find something you love.</p>
          <Link className="button" to={`${orderPath}/menu`}>
            Explore the menu
          </Link>
        </div>
      ) : (
        <div className="table-scroll detail-card">
          <table>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Preparation Note</th>
                <th scope="col">Quantity</th>
                <th scope="col">Unit Price</th>
                <th scope="col">Line Total</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* Use the saved cart line ID for editing and deleting. */}
              {cart.items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <bdi dir="auto">{item.name}</bdi>
                  </td>

                  <td>
                    <bdi dir="auto">{item.note || "No note."}</bdi>
                  </td>
                  <td>{item.quantity}</td>

                  <td dir="ltr">
                    {(item.unitPriceFils / 1000).toFixed(3)} JOD
                  </td>

                  <td dir="ltr">
                    {(item.lineTotalFils / 1000).toFixed(3)} JOD
                  </td>

                  <td className="table-actions">
                    <button
                      className="secondary"
                      type="button"
                      onClick={() => startedit(item)}
                      disabled={busy || !canChange}
                    >
                      Edit
                    </button>

                    <button
                      className="danger"
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={busy || !canChange}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="muted">Delivery is shown separately in your bill.</p>

      {editing && canChange && (
        <form className="detail-card" onSubmit={handleSave} noValidate>
          <div className="page-heading">
            <div>
              <p className="eyebrow">THE LITTLE DETAILS</p>
              <h3>
                Edit <bdi dir="auto">{editing.name}</bdi>
              </h3>
            </div>
          </div>

          <fieldset className="form-grid" disabled={busy || Boolean(notice)}>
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
            <div className="form-field">
              <label htmlFor="cart-note">Preparation note (optional)</label>
              <textarea
                id="cart-note"
                dir="auto"
                name="note"
                value={values.note}
                onChange={handleChange}
                maxLength={200}
                aria-invalid={Boolean(errors.note)}
              />
              {errors.note && <p role="alert">{errors.note}</p>}
            </div>
          </fieldset>

          <div className="page-actions detail-card-actions">
            <button type="submit" disabled={busy || Boolean(notice)}>
              {busy ? "Saving..." : "Save Changes"}
            </button>
            <button
              className="secondary"
              type="button"
              onClick={cancelEdit}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
