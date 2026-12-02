import { createSlice } from "@reduxjs/toolkit";
import { getOrdersKey, loadMyOrders } from "./appDataThunks.js";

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
    },
});

export const { clearAppData } = appDataSlice.actions;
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