import axios from "axios";

// Get one order for the signed-in user.
export async function getGroupOrder(orderId, token) {
    const response = await axios.get(
        `/api/group-orders/${encodeURIComponent(orderId)}`,
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );
    return response.data.data;
}

// Get the organizer's order summary.
export async function getOrderSummary(orderId, token) {
    const response = await axios.get(
        `/api/group-orders/${encodeURIComponent(orderId)}/summary`,
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );
    return response.data.data;
}

// Create a group  order for the signed-in user. 
export async function createGroupOrder({ restaurantId,
    title,
    closesAt,
    expectedAt,
    pickupLocation,
    deliveryFeeFils,
    note = "", },
    token,
) {
    const response = await axios.post(
        "/api/group-orders", {
        restaurantId,
        title: title.trim(),
        closesAt,
        expectedAt,
        pickupLocation: pickupLocation.trim(),
        deliveryFeeFils,
        note: note.trim(),
    },
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );
    return response.data.data;
}

// Join a group order using its shared code. 
export async function joinGroupOrder(joinCode, token) {
    const response = await axios.post(
        "/api/group-orders/join",
        { joinCode: joinCode.trim().toUpperCase() },
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    return response.data.data;
}

// Get the signed-in user's orders with optinal filters .
export async function getMyOrders(
    token,
    { role = "all", status = "" } = {},
) {
    const params = { role };
    if (status) params.status = status;

    const response = await axios.get("/api/group-orders", {
        params,
        timeout: 10000,
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data.data;
}

// Get the participants in one group order.
export async function getOrderMembers(orderId, token) {
    const response = await axios.get(
        `/api/group-orders/${encodeURIComponent(orderId)}/members`,
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    return response.data.data;
}

// Update the editable fields of one group order. 
export async function updateGroupOrder(
    orderId,
    { title, closesAt, expectedAt, pickupLocation, deliveryFeeFils, note = "" },
    token,
) {
    const response = await axios.patch(
        `/api/group-orders/${encodeURIComponent(orderId)}`,
        {
            title: title.trim(),
            closesAt,
            expectedAt,
            pickupLocation: pickupLocation.trim(),
            deliveryFeeFils,
            note: note.trim(),
        },
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`
            },
        },
    );

    return response.data.data;
}

// Get the signed-in user's cart for one order. 
export async function getMyCart(orderId, token) {
    const response = await axios.get(
        `/api/group-orders/${encodeURIComponent(orderId)}/cart`,
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`
            },
        },
    );
    return response.data.data;
}

// Add a product to the signed-in user's cart.
export async function addCartItem(orderId, { productId, quantity, note = "" }, token) {
    const response = await axios.post(
        `/api/group-orders/${encodeURIComponent(orderId)}/cart/items`,
        { productId, quantity, note: note.trim() },
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`
            },
        },
    );
    return response.data.data;
}

// Update the auqantity and note of one saved cart line.
export async function updateCartItem(orderId, itemId, { quantity, note = "" }, token) {
    const response = await axios.patch(
        `/api/group-orders/${encodeURIComponent(orderId)}/cart/items/${encodeURIComponent(itemId)}`,
        { quantity, note: note.trim() },
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`
            },
        },
    );
    return response.data.data;
}

// Delete one  saved cart line.
export async function deleteCartItem(orderId, itemId, token) {
    const response = await axios.delete(
        `/api/group-orders/${encodeURIComponent(orderId)}/cart/items/${encodeURIComponent(itemId)}`,
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`
            },
        },
    );
    return response.data.data;
}

// Leave one open order as a participant.
export async function leaveGroupOrder(orderId, token) {
    const response = await axios.delete(
        `/api/group-orders/${encodeURIComponent(orderId)}/members/me`,
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    return response.data.data;
}

// Lock one open order as its organizer.
export async function lockGroupOrder(orderId, token) {
    const respone = await axios.post(
        `/api/group-orders/${encodeURIComponent(orderId)}/lock`,
        {},
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    return respone.data.data;
}

// Reopen a locked order with va;od mew times.
export async function reopenGroupOrder(orderId, { closesAt, expectedAt }, token,) {
    const response = await axios.post(
        `/api/group-orders/${encodeURIComponent(orderId)}/reopen`,
        { closesAt, expectedAt },
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    return response.data.data;
}

// Confrim an externally  placed order and freeze its bill.
export async function confirmGroupOrder(orderId, token) {
    const response = await axios.post(
        `/api/group-orders/${encodeURIComponent(orderId)}/confirm`,
        {},
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );
    return response.data.data;
}

// Get the current user's bill for one order.
export async function getMyBill(orderId, token) {
    const response = await axios.get(
        `/api/group-orders/${encodeURIComponent(orderId)}/bill`,
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );
    return response.data.data;
}

// Change the order status using an allowed transititon.
export async function updateOrdersStatus(orderId, status, token) {
    const response = await axios.patch(
        `/api/group-orders/${encodeURIComponent(orderId)}/status`,
        { status },
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    return response.data.data;
}

// Record or correct one member's full payment.
export async function updateMemberPayment(orderId, userId, paid, token) {
    const response = await axios.patch(
        `/api/group-orders/${encodeURIComponent(orderId)}/members/${encodeURIComponent(userId)}/payment`,
        { paid },
        {
            timeout: 10000,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );
    return response.data.data;
}