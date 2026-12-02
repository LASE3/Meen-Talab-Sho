import { createAsyncThunk } from "@reduxjs/toolkit";
import { getMyOrders } from "../services/ordersService.js";


// Identify the slelceted role and status filrers.
export function getOrdersThunk({ role = "all", status = "" }) {
    return JSON.stringify([role, status]);
}

// Load the current user's orders into Redux.
export const loadMyOrders = createAsyncThunk(
    "appData/loadMyOrders",
    async ({ filters }, { rejectWithValue }) => {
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
