import { createAsyncThunk } from "@reduxjs/toolkit";
import { getMyOrders, getGroupOrder, getMyCart } from "../services/ordersService.js";


// Identify the slelceted role and status filrers.
export function getOrdersKey({ role = "all", status = "" } = {}) {
    return JSON.stringify([role, status]);
}

// Load the current user's orders into Redux.
export const loadMyOrders = createAsyncThunk(
    "appData/loadMyOrders",
    async (filters = {}, { rejectWithValue }) => {
        const token = sessionStorage.getItem("meen-talab-sho.token");


        if (!token) {
            return rejectWithValue({
                status: 401,
                code: "UNAUTHORIZED",
            });
        }

        try {
            return await getMyOrders(token, filters);
        } catch (error) {
            return rejectWithValue({
                status: error.response?.status ?? null,
                code:
                    error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
            });
        }
    },
);

// Load one order and check the current user's membership.
export const loadGroupOrder = createAsyncThunk(
    "appData/loadGroupOrder",
    async (orderId, { rejectWithValue }) => {
        const token = sessionStorage.getItem("meen-talab-sho.token");

        if (!token) {
            return rejectWithValue({ status: 401, code: "UNAUTHORIZED" });
        }

        try {
            return await getGroupOrder(orderId, token);
        } catch (error) {
            return rejectWithValue({
                status: error.response?.status ?? null,
                code:
                    error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
            });
        }
    },
);

// Load the current user's cart for one order.
export const loadCart = createAsyncThunk(
    "appData/loadCart",
    async (orderId, { rejectWithValue }) => {
        const token = sessionStorage.getItem("meen-talab-sho.token");

        if (!token) {
            return rejectWithValue({ status: 401, code: "UNAUTHORIZED" });
        }

        try {
            return await getMyCart(orderId, token);
        } catch (error) {
            return rejectWithValue({
                status: error.response?.status ?? null,
                code:
                    error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
            });
        }
    },
)