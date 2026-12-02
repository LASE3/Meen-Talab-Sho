import React, { useMemo } from "react";
import { Provider } from "react-redux";
import useAuth from "../hooks/useAuth.js";
import { createAppStore } from "../store/store.js";

// Provide a Redux store for one signed-in session.
export default function AppDataProvider({ children }) {
  const { user } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  // Start with fresh data when the account or session changes.
  const store = useMemo(() => createAppStore(), [user?.id, token]);

  return <Provider store={store}>{children}</Provider>;
}
