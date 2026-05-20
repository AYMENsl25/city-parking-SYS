# CityParking SYS - Project Report

This report provides a comprehensive overview of the CityParking project from three key perspectives: Software Architecture, Backend Development, and Frontend Development. It is designed to help your team understand the technical decisions, data flows, and prepare for any technical questions during your presentation.

---

## 1. Software Architecture Perspective

### Architecture Choice: Model-View-Controller (MVC) Pattern
We chose the **MVC architecture** (adapted for modern web development as a Client-Server architecture) because it enforces a clean separation of concerns:
- **Model (Backend Database & ORM):** Represents the data structure, constraints, and business logic (e.g., preventing overlapping reservations). Handled by Supabase (PostgreSQL) and SQLAlchemy models.
- **View (Frontend React/Next.js):** Handles the user interface, state management, and data presentation. Handled by the Next.js application.
- **Controller (Backend FastAPI Routers):** Acts as the intermediary, processing incoming HTTP requests from the View, interacting with the Models, and returning the appropriate responses. Handled by FastAPI routers and services.

**Why MVC / Client-Server?**
- **Scalability:** The frontend and backend can be scaled independently. If the frontend needs more resources for rendering, or the backend needs more power for database queries, they don't block each other.
- **Maintainability:** Team members can work on the frontend (React) and backend (Python) simultaneously without stepping on each other's toes.
- **Technology Flexibility:** It allows us to use the best tool for the job: Python/FastAPI for robust backend logic and AI integrations, and TypeScript/React for dynamic, interactive user interfaces.

### Technology Stack & Languages
- **Backend:** Python 3.11 with FastAPI. Python was chosen for its rapid development capabilities, excellent ecosystem, and the high performance of FastAPI (using ASGI).
- **Database:** PostgreSQL (hosted on Supabase). Chosen for its relational integrity, advanced indexing (`btree_gist` for overlap prevention), and scalability.
- **Frontend:** TypeScript, React 19, and Next.js 16. TypeScript provides type safety which drastically reduces runtime errors. Next.js offers optimized rendering and routing.

---

## 2. Backend Development Perspective

The backend is a RESTful API built with FastAPI and SQLAlchemy (Async mode).

### Database Linking & Integration
**How did we link the database?**
We use an asynchronous connection to a Supabase PostgreSQL instance.
1. **Connection String:** Defined in the `.env` file as `DATABASE_URL="postgresql+asyncpg://..."`. We explicitly use the `asyncpg` driver to support high-concurrency async operations in FastAPI.
2. **Session Management:** In `app/database.py`, we create an `AsyncEngine` and an `async_sessionmaker`. We use a FastAPI dependency (`get_db`) to inject a fresh database session into every request. This ensures connections are properly opened and closed per request.
3. **ORM (Object-Relational Mapping):** We use SQLAlchemy to map Python classes (in `app/models/`) to SQL tables. This prevents SQL injection and allows us to interact with the database using Python objects instead of raw SQL queries.

### API Endpoints & Authentication
**How are requests handled?**
The backend uses API Routers to group related endpoints (e.g., `/api/auth`, `/api/reservations`).

**Authentication Flow:**
We implemented stateless JWT (JSON Web Token) authentication.
1. **Login (POST `/api/auth/login`):** 
   - The frontend sends a `POST` request with email and password.
   - The backend looks up the user (Driver or Admin) and verifies the password using `passlib` with the `bcrypt` hashing algorithm.
   - If valid, the backend generates a JWT containing the user's ID (`sub`) and `role` (driver/admin) and returns it.
2. **Authorization (Dependencies):**
   - Protected endpoints use dependencies like `get_current_driver` or `require_admin`.
   - These dependencies extract the JWT from the `Authorization: Bearer <token>` header, decode it, verify the signature using our `jwt_secret`, and inject the user object into the route function.

### Key Business Logic Highlight: Overlap Prevention
When a reservation is created (`services/reservation_service.py`), we don't just rely on Python checks. We use raw SQL with PostgreSQL's `tstzrange` and the `&&` (overlap) operator to guarantee at the database level that no two active reservations can occupy the same spot at the same time.

---

## 3. Frontend Development Perspective

The frontend is a single-page application (SPA) experience built with Next.js App Router and Tailwind CSS.

### API Integration & Data Fetching
**How did we link the endpoint API?**
We centralized all API calls using an Axios client in `lib/api-client.ts`.
1. **Base URL:** Configured to point to the backend (`http://localhost:8000/api`).
2. **Interceptors:** 
   - **Request Interceptor:** Automatically retrieves the JWT from the Zustand global store and attaches it to the `Authorization` header of *every* outgoing request.
   - **Response Interceptor:** Listens for `401 Unauthorized` responses globally. If a token expires, it automatically logs the user out and redirects them to the home page.

### State Management
We use **Zustand** (`lib/auth-store.ts` and React Context `lib/parking-store.tsx`) for state management.
- **Auth Store:** Persists the JWT and user role in `localStorage` so the user remains logged in after refreshing the page.
- **Parking Store:** Manages the live state of parking zones, reservations, and drivers. It exposes a `refreshData` function that fetches the latest data from the backend and maps it into the format expected by the React components.

### Types of Requests Used
- **GET:** Used to fetch data without side effects (e.g., `GET /api/zones`, `GET /api/reservations/my`).
- **POST:** Used to create new resources or submit sensitive data (e.g., `POST /api/auth/login`, `POST /api/reservations`).
- **PUT:** Used to update existing resources (e.g., `PUT /api/reservations/{id}/cancel`).
- **DELETE:** Used to remove resources (e.g., `DELETE /api/vehicles/{id}`).

---

## 4. Potential Q&A for Presentation Preparation

Here are possible questions your professors/audience might ask, and how to answer them:

**Q1: Why did you choose FastAPI over Django or Flask for the backend?**
*Answer:* We chose FastAPI because it is significantly faster due to its asynchronous ASGI foundation. It also provides automatic API documentation (Swagger UI) out of the box and uses Pydantic for data validation, which integrates perfectly with our TypeScript frontend types.

**Q2: How do you secure user passwords?**
*Answer:* We never store plain-text passwords. We use the `bcrypt` hashing algorithm via the `passlib` library. Bcrypt is intentionally slow and incorporates a "salt," making it highly resistant to brute-force and dictionary attacks.

**Q3: How does the frontend know if a user is logged in?**
*Answer:* Upon successful login, the backend issues a JWT (JSON Web Token). The frontend stores this token securely in local state using Zustand (persisted to localStorage). For every subsequent request, an Axios interceptor automatically attaches this token to the Authorization header. If the token is missing or invalid, the backend rejects the request, and the frontend redirects to the login screen.

**Q4: How do you prevent double-booking of a parking spot?**
*Answer:* We have a two-layer defense. First, the backend checks for overlapping times in `reservation_service.py` before creating a record. Second, and more importantly, we added an `EXCLUDE USING gist` constraint on the PostgreSQL database. This ensures that even if two requests hit the server at the exact same millisecond, the database engine itself will reject the second one, guaranteeing data integrity.

**Q5: Why did you use `postgresql+asyncpg` in your database URL instead of just `postgresql`?**
*Answer:* Because FastAPI handles requests asynchronously using an event loop. If we used standard `psycopg2` (which is synchronous), database queries would block the event loop, slowing down the whole server. `asyncpg` is an asynchronous driver that allows the server to handle other requests while waiting for the database to respond.

**Q6: How did you implement the interactive parking map on the frontend?**
*Answer:* We defined a grid-based layout string in our `parking-data.ts` file (e.g., using 'S' for spots, '>' for aisles). We wrote a parser that converts this string into a 2D array of `Cell` objects. The React components then iterate over this 2D array to render the visual grid, applying dynamic CSS classes based on whether a spot's status is available, reserved, or occupied.
