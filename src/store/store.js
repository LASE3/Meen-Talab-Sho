import { configureStore } from "@reduxjs/toolkit";
import appDataReducer from "./appDataSlice.js";

// Create an independent store for one signed-in session,
export function createAppStore() {
    return configureStore({
        reducer: {
            appData: appDataReducer,
        },
    })
}