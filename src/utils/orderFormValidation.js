export const orderMessages = {
  restaurantId: "Choose an open restaurant with available menu items.",
  title: "Title must be between 3 and 80 characters.",
  closesAt: "Choose a future closing time.",
  expectedAt: "Expected time must be after closing time.",
  pickupLocation: "Pickup location must be between 3 and 160 characters.",
  deliveryFee: "Enter 0 to 100 JOD, with up to 3 decimal places.",
  note: "Note must not exceed 300 characters.",
};

// Check the values and prepare the API payload.
export function validateOrderForm(values, restaurants = null, now = Date.now()) {
  const errors = {};
  const restaurant = restaurants?.find(
    (item) => item.id === values.restaurantId,
  );

  const title = values.title.trim();
  const pickupLocation = values.pickupLocation.trim();
  const note = values.note.trim();
  const closesAt = Date.parse(values.closesAt);
  const expectedAt = Date.parse(values.expectedAt);

  const feeParts = /^(\d+)(?:\.(\d{1,3}))?$/.exec(
    values.deliveryFee.trim(),
  );

  const deliveryFeeFils = feeParts
    ? Number(feeParts[1]) * 1000 +
    Number((feeParts[2] ?? "").padEnd(3, "0"))
    : NaN;

  if (restaurants !== null && !restaurant?.isOpen) {
    errors.restaurantId = orderMessages.restaurantId;
  }

  if (title.length < 3 || title.length > 80) {
    errors.title = orderMessages.title;
  }

  if (pickupLocation.length < 3 || pickupLocation.length > 160) {
    errors.pickupLocation = orderMessages.pickupLocation;
  }

  if (note.length > 300) {
    errors.note = orderMessages.note;
  }

  if (!Number.isFinite(closesAt) || closesAt <= now) {
    errors.closesAt = orderMessages.closesAt;
  }

  if (
    !Number.isFinite(expectedAt) ||
    !Number.isFinite(closesAt) ||
    expectedAt <= closesAt
  ) {
    errors.expectedAt = orderMessages.expectedAt;
  }

  if (
    !Number.isSafeInteger(deliveryFeeFils) ||
    deliveryFeeFils < 0 ||
    deliveryFeeFils > 100000
  ) {
    errors.deliveryFee = orderMessages.deliveryFee;
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null };
  }

  return {
    errors,
    payload: {
      restaurantId: values.restaurantId,
      title,
      closesAt: new Date(closesAt).toISOString(),
      expectedAt: new Date(expectedAt).toISOString(),
      pickupLocation,
      deliveryFeeFils,
      note,
    },
  };
}

const errorFields = {
  INVALID_RESTAURANT: "restaurantId",
  RESTAURANT_CLOSED: "restaurantId",
  MENU_EMPTY: "restaurantId",
  INVALID_DEADLINE: "closesAt",
  INVALID_DELIVERY_TIME: "expectedAt",
  INVALID_FEE: "deliveryFee",
};

// Map known API errors to our own field messages.
export function getOrderFieldErrors(error) {
  const errors = {};
  const apiError = error.response?.data?.error;

  if (apiError?.code === "VALIDATION_ERROR") {
    for (const field of Object.keys(orderMessages)) {
      if (apiError.fields?.[field]) {
        errors[field] = orderMessages[field];
      }
    }

    if (apiError.fields?.deliveryFeeFils) {
      errors.deliveryFee = orderMessages.deliveryFee;
    }
  }

  const field = errorFields[apiError?.code];

  if (typeof field === "string") {
    errors[field] = orderMessages[field];
  }

  if (error.response?.status === 403) {
    errors.form = "Your account cannot create orders.";
  }

  if (error.response?.status === 404) {
    errors.restaurantId = "This restaurant no longer exists.";
  }

  return errors;
}
