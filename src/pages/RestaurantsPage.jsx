import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { getRestaurants } from "../services/restaurantsService.js";
import Icon from "../components/Icon.jsx";
import RequestError from "../components/RequestError.jsx";

// Show restaurants and search by name or category.
export default function RestaurantsPage() {
  const { user, invalidateSession } = useAuth();
  const token = sessionStorage.getItem("meen-talab-sho.token");

  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  const key = JSON.stringify([user?.id, token, attempt]);

  // Load the restaurants for the current session.
  useEffect(() => {
    let active = true;

    getRestaurants(token)
      // Keep the restaurants returned by the API.
      .then((restaurants) => {
        if (!active) return;

        setResult({
          key,
          status: "ready",
          restaurants,
        });
      })
      // Handle expired sessions and failed requests.
      .catch((error) => {
        if (!active) return;

        const httpStatus = error.response?.status;

        if (httpStatus === 401) {
          invalidateSession(token);
          return;
        }

        setResult({
          key,
          status: httpStatus === 403 ? "forbidden" : "error",
        });

        if (httpStatus !== 403) {
          console.error(
            "RESTAURANTS_LOAD_FAILED",
            error.response?.data?.error?.code ?? error.code ?? "UNKNOWN_ERROR",
          );
        }
      });

    // Ignore replies after leaving this page.
    return () => {
      active = false;
    };
  }, [token, key, invalidateSession]);

  // Update the search text.
  function handleSearchChange(e) {
    setQuery(e.target.value);
  }
  // Request a fresh restaurants list.
  function reloadRestaurants(e) {
    setAttempt((value) => value + 1);
  }

  if (result?.key !== key) {
    return <p role="status">Restaurant are loading...</p>;
  }

  if (result.status === "forbidden") {
    return (
      <section>
        <p>You cannot access the restaurants list.</p>
        <Link to="/orders">Back to Orders</Link>
      </section>
    );
  }

  if (result.status === "error") {
    return (
      <RequestError
        title="We couldn't load the restaurants."
        onRetry={reloadRestaurants}
      />
    );
  }

  const searchTerm = query.trim().toLowerCase();

  // Filter the loaded list by name or category.
  const visibleRestaurants = result.restaurants.filter((restaurants) =>
    `${restaurants.name} ${restaurants.category}`
      .toLowerCase()
      .includes(searchTerm),
  );
  return (
    <section className="restaurants-page">
      <div className="heading-row">
        <div className="page-heading">
          <span className="eyebrow">SOMETHING FOR EVERY CRAVING</span>
          <h2>Find your next favorite</h2>
          <p>Explore the menus. Choose a spot. Make it a shared meal.</p>
        </div>
        <span className="status-badge" data-status="Open">
          {result.restaurants.filter((restaurant) => restaurant.isOpen).length}{" "}
          open restaurants
        </span>
      </div>
      <div className="filter-bar">
        <div className="form-field">
          <label htmlFor="restaurant-search">Find a restaurant</label>
          <div className="search-field">
            <Icon name="search" size={18} />
            <input
              id="restaurant-search"
              type="search"
              value={query}
              onChange={handleSearchChange}
              placeholder="Search by name or cuisine..."
            />
          </div>
        </div>
        <button type="button" onClick={reloadRestaurants}>
          <Icon name="refresh" size={16} />
          Refresh list
        </button>
      </div>
      <div className="section-label">
        <h3>Restaurants</h3>
        <span className="count-pill">{visibleRestaurants.length}</span>
      </div>

      {result.restaurants.length === 0 ? (
        <p className="empty-state">No restaurants yet. Check back soon.</p>
      ) : visibleRestaurants.length === 0 ? (
        <p className="empty-state">
          No restaurants match your search. Try another name or cuisine.
        </p>
      ) : (
        <ul className="restaurant-grid">
          {/* Show each restaurants and its available acrions. */}
          {visibleRestaurants.map((restaurant, index) => (
            <li key={restaurant.id} className="restaurant-card">
              <div
                className="restaurant-art"
                data-tone={index % 3}
                aria-hidden="true"
              >
                <span>
                  <Icon
                    name={index % 3 === 2 ? "leaf" : "restaurant"}
                    size={35}
                  />
                </span>
                <span
                  className="status-badge"
                  data-status={restaurant.isOpen ? "Open" : "Closed"}
                >
                  {restaurant.isOpen ? "Open" : "Closed"}
                </span>
              </div>
              <div className="restaurant-body">
                <span className="category-label" dir="auto">
                  {restaurant.category}
                </span>
                <h3 dir="auto">{restaurant.name}</h3>
                <p dir="auto">
                  {restaurant.description || "A new place to share a meal."}
                </p>
                <span className="sr-only">
                  {restaurant.isOpen ? "Open" : "Closed"}
                </span>
                <div className="card-footer">
                  <Link
                    className="card-link"
                    to={`/restaurants/${encodeURIComponent(restaurant.id)}/menu`}
                  >
                    View menu <Icon name="arrow" size={16} />
                  </Link>
                  {restaurant.isOpen ? (
                    <Link
                      className="button button-secondary"
                      to={`/orders/new?restaurantId=${encodeURIComponent(restaurant.id)}`}
                    >
                      Start order <Icon name="plus" size={14} />
                    </Link>
                  ) : (
                    <button type="button" disabled>
                      Closed for now
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
