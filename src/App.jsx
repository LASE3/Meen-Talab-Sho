import React from "react";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import PagePlaceholder from "./pages/PagePlaceholder";
import RegisterPage from "./pages/RegisterPage";
import LoginPage from "./pages/LoginPage";
import { AuthContext, AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import OrderRoute from "./components/OrderRoute.jsx";
import OrganizerRoute from "./components/OrganizerRoute.jsx";
import AdminRestaurantsPage from "./pages/AdminRestaurantsPage.jsx";
import AdminMenuPage from "./pages/AdminMenuPage.jsx";
import RestaurantsPage from "./pages/RestaurantsPage.jsx";
import MenuPage from "./pages/MenuPage.jsx";
import NewOrderPage from "./pages/NewOrderPage.jsx";
import JoinOrderPage from "./pages/JoinOrderPage.jsx";
import MyOrdersPage from "./pages/MyOrdersPage.jsx";
import OrderDetailsPage from "./pages/OrderDetailsPage.jsx";
import EditOrderPage from "./pages/EditOrderPage.jsx";
import MyCartPage from "./pages/MyCartPage.jsx";
import AppDataProvider from "./components/AppDataProvider.jsx";

// Connect the app pages and route guards.
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppDataProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/orders" replace />} />

              <Route path="register" element={<RegisterPage />} />
              <Route path="login" element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="orders" element={<MyOrdersPage />} />
                <Route path="orders/new" element={<NewOrderPage />} />
                <Route path="orders/join" element={<JoinOrderPage />} />
                <Route path="orders/:orderId" element={<OrderRoute />}>
                  <Route index element={<OrderDetailsPage />} />
                  <Route path="cart" element={<MyCartPage />} />
                  <Route path="menu" element={<MenuPage />} />
                  <Route
                    path="billing"
                    element={<PagePlaceholder title="Billing Page" />}
                  />
                  <Route element={<OrganizerRoute />}>
                    <Route path="edit" element={<EditOrderPage />} />
                    <Route
                      path="summary"
                      element={<PagePlaceholder title="Order Summary Page" />}
                    />
                  </Route>
                </Route>

                <Route path="restaurants" element={<RestaurantsPage />} />
                <Route
                  path="restaurants/:restaurantId/menu"
                  element={<MenuPage />}
                />

                <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                  <Route
                    path="admin/restaurants"
                    element={<AdminRestaurantsPage />}
                  />
                  <Route
                    path="admin/restaurants/:restaurantId/menu"
                    element={<AdminMenuPage />}
                  />
                </Route>
              </Route>
              <Route
                path="*"
                element={
                  <section>
                    <h2>404 - Page Not Found</h2>
                    <Link to="/orders">Go back to Orders</Link>
                  </section>
                }
              />
            </Route>
          </Routes>
        </AppDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
