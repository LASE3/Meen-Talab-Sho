import { createSlice } from "@reduxjs/toolkit";
import { getOrdersKey, loadMyOrders, loadGroupOrder, loadCart } from "./appDataThunks.js";

// Create empty shared data for the current session.
function createInitialState() {
    return {
        list: {
            key: null,
            data: [],
            status: "idle",
            error: null,
            requestId: null,
        },
        listRevision: 0,
        ordersById: {},
        cartsByOrderId: {},
    };
}

const appDataSlice = createSlice({
    name: "appData",
    initialState: createInitialState(),
    reducers: {
        // Clear the shared order and cart data.
        clearAppData: createInitialState,

        // Forget one order and request a fresh list.
        forgetOrder: (state, action) => {
            const orderId = action.payload;

            delete state.ordersById[orderId];
            delete state.cartsByOrderId[orderId];

            state.list = createInitialState().list;
            state.listRevision += 1;
        }
    },
    extraReducers: (builder) => {
        builder
            // Mark the latest request as loading 
            .addCase(loadMyOrders.pending, (state, action) => {
                state.list = {
                    key: getOrdersKey(action.meta.arg),
                    data: [],
                    status: "loading",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            // Save only the latest rquest's orders.
            .addCase(loadMyOrders.fulfilled, (state, action) => {
                if (state.list.requestId !== action.meta.requestId) return;

                state.list.data = action.payload;
                state.list.status = "ready";
                state.list.error = null;
                state.list.requestId = null;
            })
            // Save only the latest request's orders.
            .addCase(loadMyOrders.rejected, (state, action) => {
                if (state.list.requestId !== action.meta.requestId) return;

                state.list.status = action.meta.aborted ? "idle" : "error";
                state.list.error = action.meta.aborted ? null : action.payload ?? {
                    status: null,
                    code: action.error.code ?? "UNKNOWN_ERROR",
                };
                state.list.requestId = null;
            });
        builder
            // Start a fresh ckeck for this order.
            .addCase(loadGroupOrder.pending, (state, action) => {
                state.ordersById[action.meta.arg] = {
                    data: null,
                    status: "loading",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            // Save the latest reply for this order.
            .addCase(loadGroupOrder.fulfilled, (state, action) => {
                const entry = state.ordersById[action.meta.arg];
                if (!entry || entry.requestId !== action.meta.requestId) return;

                entry.data = action.payload;
                entry.status = "ready";
                entry.error = null;
                entry.requestId = null;
            })
            // Save an access error or allow another attempt.
            .addCase(loadGroupOrder.rejected, (state, action) => {
                const entry = state.ordersById[action.meta.arg];
                if (!entry || entry.requestId !== action.meta.requestId) return;

                entry.status = action.meta.aborted ? "idle" : "error";
                entry.error = action.meta.aborted ? null : action.payload ?? {
                    status: null,
                    code: action.error.code ?? "UNKNOWN_ERROR",
                };
                entry.requestId = null;
            });
        builder
            // Start loading this user's cart. 
            .addCase(loadCart.pending, (state, action) => {
                state.cartsByOrderId[action.meta.arg] = {
                    data: null,
                    status: "loading",
                    error: null,
                    requestId: action.meta.requestId,
                };
            })
            // Save the latest cart reply.
            .addCase(loadCart.fulfilled, (state, action) => {
                const entry = state.cartsByOrderId[action.meta.arg];
                if (!entry || entry.requestId !== action.meta.requestId) return;

                entry.data = action.payload;
                entry.status = "ready";
                entry.error = null;
                entry.requestId = null;
            })
            // Save a loading error or allow another attempt.
            .addCase(loadCart.rejected, (state, action) => {
                const entry = state.cartsByOrderId[action.meta.arg];
                if (!entry || entry.requestId !== action.meta.requestId) return;

                entry.status = action.meta.aborted ? "idle" : "error";
                entry.error = action.meta.aborted
                    ? null
                    : action.payload ?? {
                        status: null,
                        code: action.error.code ?? "UNKNOWN_ERROR",
                    };
                entry.requestId = null;
            })
    },
});

export const { clearAppData, forgetOrder } = appDataSlice.actions;
export default appDataSlice.reducer;

// Count pieces from the saved items of one order's cart.
export function selectCartQuantity(state, orderId) {
    const items =
        state.appData.cartsByOrderId[orderId]?.data?.items ?? [];

    return items.reduce(
        (total, item) => total + item.quantity,
        0,
    );
}