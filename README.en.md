# Meen Talab Sho | مين طالب شو؟

[العربية](README.md) | English

A React application for organizing group food orders. An organizer creates an order from a restaurant and shares a join code with others. Each member chooses items in a separate cart. The application displays grouped items and individual bills, splits delivery fees, and records receipt of payments.

The interface uses React, React Router, Redux Toolkit, and Axios. API operations run locally in the browser through MSW; no backend server or external database is required.

[GitHub repository](https://github.com/LASE3/Who-ordered-what-)

## Run locally

Requirements: **Node.js 22.12 or later** and npm.

To download and run the project:

~~~bash
git clone https://github.com/LASE3/Who-ordered-what-.git meen-talab-sho
cd meen-talab-sho
npm ci
npm run dev
~~~

If you already have a copy of the project, open a terminal in its directory and run the last two commands.

Open the **Local** URL printed by Vite in the terminal. The port may change if another project is using it, so use the URL printed for this project.

MSW uses a Service Worker, which requires `localhost`, `127.0.0.1`, or HTTPS. An HTTP **Network** URL is not sufficient to run the simulation on another phone. You can test the mobile layout using device mode in your desktop browser's developer tools.

The simulation starts in `src/main.jsx` before the application loads and sends API requests.

## Implemented features

- Registration, login, logout, and session restoration after a page refresh, with password visibility controls.
- Route protection based on authentication, order membership, and organizer or administrator permissions.
- Restaurant browsing and search by name or category, with menu filtering by category.
- Administrator tools for adding and editing restaurants and managing their products, prices, and availability.
- Group order creation, joining with a six-character alphanumeric code, and sharing or copying the code.
- A personal orders list filtered by role and order status, with each order kept independent.
- A separate cart for each member, including adding items, editing quantities and notes, and removing items.
- A deadline countdown, manual or automatic locking, reopening with a new deadline, and cancellation before confirmation.
- A summary grouped by product and preparation note, with separate member bills.
- Final bill snapshots at confirmation, delivery status tracking, and recording or correcting receipt of full payments.
- Loading, empty, and error states, retry controls for failed requests, and duplicate submission prevention while saving.
- A responsive design, saved light and dark themes, a site icon, and keyboard support.
- An **LTR** interface layout with Arabic and English text isolated using `dir="auto"` and `bdi`.

## Pages and permissions

| Route | Purpose | Access |
|---|---|---|
| `/login` | Login | Guests |
| `/register` | Create a member account | Public registration route |
| `/orders` | My orders and filters | Authenticated users |
| `/orders/new` | Create an order | Authenticated users |
| `/orders/join` | Join using a code | Authenticated users |
| `/restaurants` | Browse and search restaurants | Authenticated users |
| `/restaurants/:restaurantId/menu` | View a restaurant's menu | Authenticated users |
| `/orders/:orderId` | Order details, members, and join code | Order members |
| `/orders/:orderId/menu` | Browse the menu and add cart items | Order members; adding requires an open order |
| `/orders/:orderId/cart` | Current user's cart | Order members |
| `/orders/:orderId/billing` | Current user's bill | Order members |
| `/orders/:orderId/edit` | Edit order details | Order organizer; saving requires an open order |
| `/orders/:orderId/summary` | Group summary and member bills | Order organizer |
| `/admin/restaurants` | Manage restaurants | Administrators |
| `/admin/restaurants/:restaurantId/menu` | Manage menu items | Administrators |

`orderId` is the order identifier in its URL. Enter the join code on the `/orders/join` page.

Administrator permissions apply to catalog management. Organizer permissions apply to the order a user created; an administrator does not automatically gain organizer permissions over other users' orders.

Also open these pages from the **same running application URL**:

| Route | Content |
|---|---|
| `/Requirements.html` | Project requirements, all 33 tasks, and assessment rules |
| `/API_Guide.html` | API documentation, errors, and permissions |
| `/mock-tools.html` | API testing, data export and import, and simulated latency, failures, and session expiration |

## Demo accounts

The password for all accounts below is **`Demo123!`**.

| Name | Email | Role |
|---|---|---|
| Omar | `omar@example.test` | Member |
| Sara | `sara@example.test` | Member |
| Laith | `laith@example.test` | Member |
| Mahmoud | `mahmoud@example.test` | Member |
| Noor | `noor@example.test` | Member |
| Rana | `rana@example.test` | Member |
| Huda | `huda@example.test` | Member |
| Ahmad | `ahmad@example.test` | Member |
| Khaled | `khaled@example.test` | Member |
| System administrator | `admin@example.test` | Admin |

Public registration creates a `member` account. Restaurants are data records and do not have login accounts.

The seed data includes two independent orders:

| Order | Join code | Organizer | Member count |
|---|---|---|---|
| `o-demo` | `TEAM01` | Omar | 5 |
| `o-burger` | `TEAM02` | Laith | 4 |

Seed deadlines are calculated during initial setup or a reset; refreshing the page does not extend them. Once a deadline passes, the order becomes `Locked`. You can create a new test order or reopen a locked order as its organizer with a valid new deadline.

## Order lifecycle and billing

~~~mermaid
stateDiagram-v2
    state "Out for Delivery" as OutForDelivery
    [*] --> Open
    Open --> Locked: Deadline or organizer locks
    Locked --> Open: Reopen with a new deadline
    Locked --> Confirmed: Organizer confirms
    Confirmed --> OutForDelivery
    OutForDelivery --> Delivered
    Open --> Cancelled
    Locked --> Cancelled
~~~

- While `Open`, members can join, leave, and change their carts. Carts become read-only after locking.
- Confirmation saves a snapshot of items, prices, and bills. Later catalog changes do not change the finalized amounts.
- Confirmation records an order placed outside the application; the application does not contact the restaurant.
- All API monetary amounts are integers in **fils**; for example, `4500` is displayed as `4.500 JOD`.
- Delivery fees are shared only by members with cart items, including the organizer when their cart is not empty.
- Any remaining fils are distributed by earliest join time, with member ID used to break ties. Members with empty carts do not pay delivery fees.
- Adding the same product with the same note to a member's cart merges the quantity. The group summary combines quantities by product and note; different notes remain on separate lines.
- Recording payment means recording receipt of the **full amount outside the application**. The record can be undone to correct it. Partial payments and payment gateways are not supported.

## State management and code organization

| Tool | Use in this project |
|---|---|
| `AuthContext` and `useAuth` | Current user, session checks, login, logout, and session invalidation |
| Redux Toolkit | Shared order lists, order details, and carts, including request and error states |
| `AppDataProvider` and `useMemo` | Create a new store when the user or token changes to prevent account data from mixing |
| `useReducer` | Values, errors, and submission state for order creation and editing forms |
| `useState` | Local form values, filters, and display state |
| `useEffect` | Fetch data, check sessions, and run the countdown with effect cleanup |
| `useRef` and request identifiers | Prevent duplicate submissions and ignore stale responses after account changes or navigation |
| `useCallback` | Stabilize reload and session invalidation functions used by effects |

A user action passes from a component to an Axios service, then to the API simulated by MSW. After success, state is updated or data is fetched again, and React updates the display. Billing calculations and permission rules come from the simulation; the interface uses the API to display results and perform operations.

~~~text
src/
├── components/   Shared elements, route guards, cart, and organizer controls
├── context/      AuthContext
├── hooks/        useAuth and useOrderDeadline
├── pages/        Member and administrator pages
├── reducers/     Order form reducer
├── services/     Axios services for authentication, restaurants, and orders
├── store/        Redux store, slice, and thunks
├── utils/        Order field validation
├── mocks/        Supplied API simulation, storage, and test tools
├── App.jsx       Routes and access guard configuration
├── main.jsx      Start the simulation, then mount the application
├── styles.css    Responsive styling
└── dark.css      Dark theme styling

public/
├── data/db.json  Seed data
├── favicon.svg   Site icon
├── Requirements.html
└── API_Guide.html

docs/             Tasks and API examples
tests/            Simulation rules and storage tests
mock-tools.html   Simulation tools interface
~~~

## Persistence and JSON files

| Data | Storage |
|---|---|
| Simulated accounts, restaurants, orders, carts, and bills | `localStorage`: `meen-talab-sho.db.v1` |
| Current tab's user token | `sessionStorage`: `meen-talab-sho.token` |
| Light or dark theme preference | `localStorage`: `meen-talab-sho.theme` |
| Current tab's simulated latency and failure settings | `sessionStorage`: `meen-talab-sho.mock-config.v1` |

`public/data/db.json` contains the seed data. Changes made during use are saved in the browser and survive a refresh. They are not automatically written to project files on disk.

To export and restore a copy:

1. Open `/mock-tools.html` in the same browser and at the application URL used for the test.
2. Click **Export updated JSON** (**«تصدير JSON محدث»**) and save `db-export.json`.
3. The file contains the current data with `"sessions": []`. Exporting does not end the application's current session.
4. To restore the copy, select it through **Import JSON** (**«استيراد JSON»**) and confirm replacement of the current data.
5. Return to the application, refresh, and log in again; importing invalidates the simulation database's old sessions.

Importing and **Reset seed data** (**«إعادة بيانات البداية»**) replace the current data, so export a copy first. Editing `public/data/db.json` alone does not update a browser database that has already been initialized. Absolute deadlines in an exported file are not extended on import, and an order whose deadline has passed may become locked.

Exports contain simulated accounts and their visible training passwords. Use fictional data when preparing the submission copy.

## Multiple users and simulated errors

The simplest testing approach is to switch accounts through Logout in the same tab. You can also use tabs in the same browser at the same site URL, signing in with the intended account in each tab. A token may initially be copied when a new tab is opened from an existing one.

Order data does not update in real time between tabs; use Refresh controls or reopen the page to fetch it. Different browsers and devices do not share data. Changing the port or switching between `localhost` and `127.0.0.1` uses a different storage area.

From `/mock-tools.html`, you can:

- Set a delay between `0` and `10000 ms`.
- Fail the next API request once with `503`, before changing any data.
- End all sessions; the next protected request requires login again.

Latency and failure settings apply to the same tab. When returning to the application, the session check may consume the first request configured to fail. The test token field in the simulation tools is independent of the application's login token.

## Tests and build

~~~bash
npm test
npm run build
npm run preview
~~~

- `npm test`: Node tests for API rules, permissions, billing, storage, export, and import.
- `npm run build`: Build the React application and simulation tools into `dist/`.
- `npm run preview`: Run a local preview of the build; open the printed Local URL.

**Last local verification: December 9, 2026 — all 19 tests passed, and the build succeeded.** Simulation tests are not automated tests of the React interface.

Completed manual checks included:

- [x] Registration, login, logout, and session restoration after a refresh.
- [x] Narrow-screen use, keyboard navigation, and Arabic and English text display.
- [x] Account, order, quantity, and note persistence after refreshing and logging in again.
- [x] JSON export and import, restoring a previous quantity and requiring a fresh login.
- [x] One order shared by Omar, Sara, and Laith without mixing their carts.
- [x] A member with an empty cart, quantity and note edits, and item grouping by note.
- [x] Delivery fee splitting and agreement between member bill totals and the group total.
- [x] Locking to prevent cart edits, then confirming and finalizing bills.
- [x] Blocking participants from organizer-only order editing and summary URLs.
- [x] An unknown order, a protected URL before login, and order deadline and session expiration.
- [x] Temporary failures and retries without losing saved changes or duplicating a save.

## Current limitations

This is a learning project with a local simulation. It does not provide production authentication, JWTs, a shared server database, actual restaurant communication, electronic payments, or live order updates between devices.

Training passwords and sessions can be inspected locally. The interface stores the session token and does not separately persist the login password. A simulated session lasts eight hours.

Closing the browser stops the interface and countdown. Deadline rules are checked on the next API request, so the correct lock state is applied when returning. Restaurants and products are not deleted; open and availability states preserve historical records.

The assignment does not require deployment to a server.

## Documentation and submission files

- [Project requirements, work rules, and assessment](public/Requirements.html)
- [Supplied API documentation](public/API_Guide.html)
- [Task list](docs/tasks.json)
- [API examples](docs/api-examples.json)

For submission, include a `db-export.json` file containing fictional data and screenshots alongside the code, README, and `package-lock.json`. The manual checklist above documents the scenarios tested. Save these attachments inside the repository when preparing them; exporting to Downloads alone does not add them to GitHub.

Git ignores `node_modules/` and `dist/` through `.gitignore`.

The simulation infrastructure, seed data, and test tools were supplied with the original assignment, prepared by **Yanal Abuhadhoud — Version 1.1**. The work rules and permitted references are described in the requirements page linked above.
