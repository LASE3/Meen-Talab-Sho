import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import React, { useState } from "react";
import Icon from "./Icon.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

const navigation = [
  { to: "/orders", label: "My orders", icon: "orders", end: true },
  { to: "/restaurants", label: "Restaurants", icon: "restaurant" },
  { to: "/orders/new", label: "Create an order", icon: "plus" },
  { to: "/orders/join", label: "Join an order", icon: "join" },
];

// Show the shared header and the current page.
export default function Layout() {
  const { user, status, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogginOut, setIsLogginOut] = useState(false);
  const isGuest = !user;
  const pageLabel = location.pathname.startsWith("/admin")
    ? "Restaurant management"
    : location.pathname.startsWith("/restaurants")
      ? "Discover restaurants"
      : location.pathname === "/orders/new"
        ? "Create an order"
        : location.pathname === "/orders/join"
          ? "Join your group"
          : location.pathname === "/orders"
            ? "Your workspace"
            : "Order workspace";

  // Sign out and open the login page.
  async function handleLogout() {
    if (isLogginOut) return;

    setIsLogginOut(true);

    const logoutRequest = logout();
    navigate("/login", { replace: true });

    try {
      await logoutRequest;
    } finally {
      setIsLogginOut(false);
    }
  }

  return (
    <div className={`app-shell${isGuest ? " is-guest" : ""}`}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar" aria-label="Main navigation">
        <Link to="/orders" className="brand" aria-label="Meen Talab Sho home">
          <span className="brand-mark">
            <Icon name="restaurant" size={26} />
          </span>
          <span>
            <strong lang="ar">مين طالب شو؟</strong>
            <small>GOOD FOOD, TOGETHER.</small>
          </span>
        </Link>
        {!isGuest && (
          <>
            <span className="nav-caption">WORKSPACE</span>
            <nav className="main-nav" lang="en">
              {navigation.map(({ to, label, icon, end }) => (
                <NavLink key={to} to={to} end={end}>
                  <Icon name={icon} />
                  <span>{label}</span>
                </NavLink>
              ))}
              {user?.role === "admin" && (
                <NavLink to="/admin/restaurants">
                  <Icon name="settings" />
                  <span>Manage restaurants</span>
                </NavLink>
              )}
            </nav>
            <div className="sidebar-note">
              <span className="note-icon">
                <Icon name="leaf" size={24} />
              </span>
              <strong>
                A little less planning.
                <br />A lot more sharing.
              </strong>
              <p>Bring your people together around a good meal.</p>
              <Link to="/orders/new">
                Start a group order <Icon name="arrow" size={16} />
              </Link>
            </div>
            <div className="sidebar-account">
              <span className="avatar">
                {user.name?.trim().slice(0, 1) || "U"}
              </span>
              <div>
                <strong dir="auto">{user.name}</strong>
                <small>
                  {user.role === "admin"
                    ? "Administrator"
                    : "Personal workspace"}
                </small>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={handleLogout}
                disabled={isLogginOut}
                aria-label={isLogginOut ? "Logging out" : "Log out"}
              >
                <Icon name="logout" size={18} />
              </button>
            </div>
          </>
        )}
        {isGuest && (
          <div className="guest-actions">
            <ThemeToggle />
            {status === "anonymous" && (
              <nav className="guest-nav">
                <NavLink to="/login">Log in</NavLink>
                <NavLink to="/register" className="button button-primary">
                  Get started <Icon name="arrow" size={17} />
                </NavLink>
              </nav>
            )}
          </div>
        )}
      </aside>
      <div className="workspace" lang="en" dir="ltr">
        {!isGuest && (
          <header className="topbar">
            <div className="breadcrumb">
              <span>Meen Talab Sho</span>
              <span aria-hidden="true">/</span>
              <strong>{pageLabel}</strong>
            </div>
            <div className="topbar-actions">
              <ThemeToggle />
              <div className="topbar-user">
                <span className="connection-dot" />
                <span>
                  Welcome back, <strong dir="auto">{user.name}</strong>
                </span>
                <span className="avatar avatar-small">
                  {user.name?.trim().slice(0, 1) || "U"}
                </span>
              </div>
            </div>
          </header>
        )}
        <main id="main-content" className="main-content" tabIndex={-1}>
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>Made for shared meals & good company.</span>
          <span>
            مين طالب شو؟ <span aria-hidden="true">✦</span>
          </span>
        </footer>
      </div>
    </div>
  );
}
