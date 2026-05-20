# 🚗 CityParking SYS — Final Project Plan
**Architecture:** MVC (Model · View · Controller)
**Backend:** FastAPI (Python) · **Frontend:** React + Vite · **Database:** PostgreSQL on Supabase

---

## ✅ Current Status

| Item | Status |
|------|--------|
| Database schema designed (4NF) | ✅ Done |
| MySQL local version (city_parking_sys) | ✅ Done |
| Supabase project created | ✅ Done |
| PostgreSQL schema deployed to Supabase | ✅ Done |
| All tables, views, triggers, functions live | ✅ Done |
| FastAPI backend | 🔲 Next |
| React + Vite frontend | 🔲 After backend |
| Deployment (Railway + Vercel) | 🔲 Last |

---

## 🗄️ Database — Supabase (PostgreSQL)

### Connection Details
```
Host:     aws-1-eu-central-1.pooler.supabase.com
Port:     5432
Database: postgres
User:     postgres.xvmmegjnbwczmyjdvwbg
Method:   Session Pooler (IPv4 compatible)
```

### For FastAPI `.env` file
```env
DATABASE_URL=postgresql+asyncpg://postgres.xvmmegjnbwczmyjdvwbg:[YOUR-PASSWORD]@aws-1-eu-central-1.pooler.supabase.com:5432/postgres
```

> ⚠️ **Never commit your `.env` file to GitHub. Add it to `.gitignore`.**

### Tables Created (10 tables — 4NF)
| Table | Purpose |
|-------|---------|
| `driver` | Registered users of the system |
| `driver_phone` | Phone numbers (separate table = 4NF fix) |
| `vehicle` | Vehicles owned by drivers |
| `parking_zone` | Parking areas with pricing |
| `parking_spot` | Individual physical spaces |
| `reservation` | Bookings linking vehicle + spot + time |
| `payment` | Transactions per reservation |
| `violation` | Infractions tied to reservations |
| `admin` | System administrators |
| `notification` | Alerts sent to drivers |

### Views Created (4 views)
| View | Purpose |
|------|---------|
| `spot_availability` | Real-time: is each spot free right now? |
| `zone_summary` | Admin KPIs: revenue + occupancy per zone |
| `driver_reservation_summary` | Full booking history with all joins |
| `active_violations` | Unresolved violations for admin panel |

### Triggers Created (3 triggers)
| Trigger | When it fires |
|---------|--------------|
| `trg_after_reservation_insert` | New reservation → marks spot occupied |
| `trg_after_reservation_update` | Status changes → syncs spot availability |
| `trg_after_violation_insert` | New violation → moves reservation to 'violated' |

### Function Created
| Function | What it does |
|----------|-------------|
| `calculate_fee(spot_id, start, end)` | Computes fee from zone pricing — no hardcoded numbers |

---

## 🏗️ MVC Architecture

This project follows a strict **MVC (Model–View–Controller)** pattern split across backend and frontend:

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)              │
│                                                             │
│   VIEW  →  Pages + Components (what the user sees)         │
│             Login.jsx, Dashboard.jsx, ParkingZones.jsx...   │
└────────────────────────┬────────────────────────────────────┘
                         │  HTTP requests (axios)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                      BACKEND (FastAPI)                      │
│                                                             │
│  CONTROLLER → routers/  (receive HTTP, call service)        │
│               auth.py, reservations.py, payments.py...      │
│                                                             │
│  SERVICE    → services/ (business logic, rules)             │
│               auth_service.py, reservation_service.py...    │
│                                                             │
│  MODEL      → models/   (SQLAlchemy ORM, maps to DB tables) │
│               driver.py, reservation.py, payment.py...      │
└────────────────────────┬────────────────────────────────────┘
                         │  SQL queries (SQLAlchemy)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│               DATABASE (PostgreSQL on Supabase)             │
│        10 tables · 4 views · 3 triggers · 1 function        │
└─────────────────────────────────────────────────────────────┘
```

### How each layer works

**Model** (`backend/app/models/`)
- SQLAlchemy ORM classes that map 1:1 to your Supabase tables
- Never contain business logic — just table structure + relationships
- Example: `Driver`, `Reservation`, `ParkingSpot`

**View** (`frontend/src/pages/` + `frontend/src/components/`)
- React components that render the UI
- Never talk to the database directly — always through the API
- Example: `Login.jsx`, `ParkingZones.jsx`, `AdminDashboard.jsx`

**Controller** (`backend/app/routers/`)
- FastAPI route functions that receive HTTP requests
- Kept thin — they only parse input, call a service, return the response
- Example: `POST /api/reservations` calls `reservation_service.create_reservation()`

**Service** (`backend/app/services/`)
- All business logic lives here only
- Fee calculation, conflict checks, payment validation, notification creation
- Example: `reservation_service.py` does the overlap check before inserting

---

## 📁 Full Project Structure

```
cityparking/
│
├── backend/                          # FastAPI (Python)
│   ├── .env                          # ← your secrets go here (never commit)
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                   # App entry + all routers registered
│   │   ├── config.py                 # Reads .env via pydantic-settings
│   │   ├── database.py               # SQLAlchemy engine + get_db() dependency
│   │   │
│   │   ├── models/                   # M — ORM classes (one per table)
│   │   │   ├── __init__.py
│   │   │   ├── driver.py
│   │   │   ├── vehicle.py
│   │   │   ├── parking_zone.py
│   │   │   ├── parking_spot.py
│   │   │   ├── reservation.py
│   │   │   ├── payment.py
│   │   │   ├── violation.py
│   │   │   ├── admin.py
│   │   │   └── notification.py
│   │   │
│   │   ├── schemas/                  # Pydantic: validate input + shape output
│   │   │   ├── driver.py
│   │   │   ├── vehicle.py
│   │   │   ├── parking.py
│   │   │   ├── reservation.py
│   │   │   ├── payment.py
│   │   │   ├── violation.py
│   │   │   └── notification.py
│   │   │
│   │   ├── services/                 # Business logic (fee calc, conflict check)
│   │   │   ├── auth_service.py
│   │   │   ├── reservation_service.py
│   │   │   ├── payment_service.py
│   │   │   └── violation_service.py
│   │   │
│   │   ├── routers/                  # C — HTTP route handlers (thin controllers)
│   │   │   ├── auth.py               # POST /api/auth/login, /register
│   │   │   ├── drivers.py            # GET  /api/drivers
│   │   │   ├── vehicles.py           # GET/POST/DELETE /api/vehicles
│   │   │   ├── zones.py              # GET  /api/zones, /zones/{id}/available
│   │   │   ├── reservations.py       # CRUD /api/reservations
│   │   │   ├── payments.py           # POST /api/payments
│   │   │   ├── violations.py         # GET/POST /api/violations
│   │   │   ├── notifications.py      # GET  /api/notifications/my
│   │   │   └── admin.py              # GET  /api/admin/stats
│   │   │
│   │   └── dependencies/
│   │       └── auth.py               # JWT decode → get_current_driver/admin
│   │
└── frontend/                         # React + Vite
    ├── .env                          # VITE_API_BASE_URL=...
    ├── vite.config.js
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   │
    │   ├── api/                      # Axios API client layer
    │   │   ├── client.js             # Base axios + JWT interceptor
    │   │   ├── zones.js
    │   │   ├── reservations.js
    │   │   ├── payments.js
    │   │   └── violations.js
    │   │
    │   ├── pages/                    # V — Route-level page components
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── driver/
    │   │   │   ├── Dashboard.jsx
    │   │   │   ├── MyVehicles.jsx
    │   │   │   ├── ParkingZones.jsx
    │   │   │   ├── MyReservations.jsx
    │   │   │   ├── Violations.jsx
    │   │   │   └── Notifications.jsx
    │   │   └── admin/
    │   │       ├── AdminDashboard.jsx
    │   │       ├── AllDrivers.jsx
    │   │       ├── AllReservations.jsx
    │   │       └── AllViolations.jsx
    │   │
    │   ├── components/               # Reusable UI pieces
    │   │   ├── layout/
    │   │   │   ├── Sidebar.jsx
    │   │   │   └── Navbar.jsx
    │   │   ├── SpotPicker.jsx
    │   │   ├── PaymentModal.jsx
    │   │   ├── ZoneCard.jsx
    │   │   └── ViolationBadge.jsx
    │   │
    │   ├── store/                    # Zustand global state
    │   │   └── authStore.js          # stores JWT token + user role
    │   │
    │   └── hooks/
    │       ├── useAuth.js
    │       └── useReservations.js
```

---

## 🔗 API Endpoints

### Auth — `/api/auth`
| Method | Endpoint | Who |
|--------|----------|-----|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public — returns JWT + role |
| GET  | `/auth/me` | Driver/Admin |

### Drivers — `/api/drivers`
| Method | Endpoint | Who |
|--------|----------|-----|
| GET  | `/drivers` | Admin only |
| GET  | `/drivers/{id}` | Admin |
| PUT  | `/drivers/{id}/deactivate` | Admin |

### Vehicles — `/api/vehicles`
| Method | Endpoint | Who |
|--------|----------|-----|
| GET  | `/vehicles/my` | Driver |
| POST | `/vehicles` | Driver |
| DELETE | `/vehicles/{id}` | Driver |

### Zones & Spots — `/api/zones`
| Method | Endpoint | Who |
|--------|----------|-----|
| GET | `/zones` | Public |
| GET | `/zones/{id}/spots` | Auth |
| GET | `/zones/{id}/available?start=...&end=...` | Auth |

### Reservations — `/api/reservations`
| Method | Endpoint | Who |
|--------|----------|-----|
| GET  | `/reservations/my` | Driver |
| GET  | `/reservations` | Admin |
| POST | `/reservations` | Driver |
| GET  | `/reservations/fee-preview` | Driver |
| PUT  | `/reservations/{id}/cancel` | Driver/Admin |

### Payments — `/api/payments`
| Method | Endpoint | Who |
|--------|----------|-----|
| POST | `/payments` | Driver |
| GET  | `/payments/my` | Driver |
| GET  | `/payments` | Admin |

### Violations — `/api/violations`
| Method | Endpoint | Who |
|--------|----------|-----|
| GET  | `/violations/my` | Driver |
| GET  | `/violations` | Admin |
| POST | `/violations` | Admin |
| PUT  | `/violations/{id}/resolve` | Admin |

### Notifications — `/api/notifications`
| Method | Endpoint | Who |
|--------|----------|-----|
| GET | `/notifications/my` | Driver |
| PUT | `/notifications/{id}/read` | Driver |

### Admin — `/api/admin`
| Method | Endpoint | Who |
|--------|----------|-----|
| GET | `/admin/stats` | Admin |
| GET | `/admin/zone-report` | Admin |

---

## 🔐 Auth Flow (JWT)

```
REGISTER:
  Driver sends name + email + password
  → bcrypt hashes password → stored in driver.password_hash
  → 201 Created

LOGIN:
  Driver sends email + password
  → bcrypt verifies hash
  → JWT issued: { sub: driver_id, role: "driver", exp: 24h }
  → Frontend stores token in sessionStorage
  → Every axios request adds: Authorization: Bearer <token>

ADMIN LOGIN:
  Same flow but checks admin table
  → JWT issued: { sub: admin_id, role: "admin", exp: 24h }
  → Frontend redirects to /admin/dashboard

PROTECTED ROUTES:
  FastAPI dependency get_current_driver() decodes JWT on every request
  Role mismatch → 403 Forbidden
  Expired token → 401 Unauthorized
```

---

## 🛠️ Tech Stack

### Backend
```
fastapi==0.115.0
uvicorn[standard]==0.30.0
sqlalchemy==2.0.36
asyncpg==0.29.0          ← PostgreSQL async driver for Supabase
pydantic[email]==2.9.0
pydantic-settings==2.5.0
python-jose[cryptography] ← JWT
passlib[bcrypt]           ← password hashing
python-multipart          ← form data
python-dotenv             ← reads .env file
```

### Frontend
```
react + vite              ← UI framework
react-router-dom          ← page routing
axios                     ← HTTP client
zustand                   ← global state (auth token, user)
@tanstack/react-query     ← server state + caching
react-hot-toast           ← notifications
date-fns                  ← date formatting
tailwindcss               ← styling
```

---

## 🚀 Build Phases

### Phase 1 — Backend Foundation ← WE ARE HERE NEXT
- [ ] Create `backend/` folder
- [ ] Set up Python venv + install packages
- [ ] Write `.env` with Supabase DATABASE_URL
- [ ] Write `config.py`, `database.py`
- [ ] Write all 10 SQLAlchemy models
- [ ] Write all Pydantic schemas
- [ ] Run server → confirm `/docs` loads

### Phase 2 — Auth
- [ ] `auth_service.py` — register + login + JWT
- [ ] `dependencies/auth.py` — JWT decoder
- [ ] `routers/auth.py` — POST /register, POST /login
- [ ] Test in Swagger UI

### Phase 3 — Core Booking Flow
- [ ] `routers/zones.py` — list zones + availability check
- [ ] `reservation_service.py` — conflict check + fee calc
- [ ] `routers/reservations.py` — create + cancel
- [ ] `routers/payments.py` — pay + complete reservation
- [ ] Test full booking flow in Swagger UI

### Phase 4 — Violations + Notifications + Admin
- [ ] `violation_service.py` + router
- [ ] `routers/admin.py` — stats + zone report
- [ ] `routers/notifications.py`

### Phase 5 — Frontend
- [ ] Scaffold React + Vite + Tailwind
- [ ] axios client with JWT interceptor
- [ ] Login / Register pages
- [ ] Driver dashboard: zones, spot picker, reservations
- [ ] Admin dashboard: drivers, all reservations, violations

### Phase 6 — Deploy
- [ ] Backend → Railway (free) connected to Supabase
- [ ] Frontend → Vercel (free)
- [ ] Update CORS in FastAPI with Vercel URL
- [ ] Final end-to-end test

---

## 🌐 Deployment Targets

| Layer | Platform | Cost | Notes |
|-------|----------|------|-------|
| Database | Supabase | Free | ✅ Already live |
| Backend API | Railway | Free tier | Connects to Supabase |
| Frontend | Vercel | Free | Auto-deploy from GitHub |

### Final URLs (after deploy)
```
API:      https://cityparking-api.up.railway.app
Docs:     https://cityparking-api.up.railway.app/docs
Frontend: https://cityparking.vercel.app
```

---

## 💡 Key Business Rules

| Rule | Where enforced |
|------|---------------|
| No two active reservations on same spot at same time | `reservation_service.py` conflict check |
| Fee calculated at booking time and locked | `calculate_fee()` called on INSERT |
| Minimum 30 minutes billed | `calculate_fee()` uses `GREATEST(hours, 0.5)` |
| EV spots cost extra | `fee += hours × ev_surcharge` |
| Disabled spots get discount | `fee *= (1 - disabled_discount)` |
| Only active reservations can be paid | `payment_service.py` checks status |
| Only the owning driver can cancel | `reservation_service.py` checks driver_id |
| Violation auto-moves reservation to 'violated' | Supabase trigger |
| Spot occupancy auto-syncs | Supabase trigger |

---

## 📋 Quick Start (once we build it)

```bash
# ── Backend ──────────────────────────────────────
cd backend
python -m venv venv
source venv/bin/activate      # Mac/Linux
venv\Scripts\activate         # Windows

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# → open http://localhost:8000/docs

# ── Frontend ─────────────────────────────────────
cd frontend
npm install
npm run dev
# → open http://localhost:5173
```
