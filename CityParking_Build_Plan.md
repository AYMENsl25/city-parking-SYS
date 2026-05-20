# 🚗 CityParking SYS — Full-Stack Rebuild Plan
**Architecture:** MVC · **Backend:** FastAPI (Python) · **Frontend:** React + Vite · **Database:** PostgreSQL on Supabase

---

## ⚠️ Critical Note on Supabase

Supabase runs **PostgreSQL**, not MySQL. Your current `.sql` file uses MySQL-specific syntax. You have two options:

| Option | Host | Notes |
|---|---|---|
| ✅ **Recommended** | Supabase (PostgreSQL) | Migrate schema to Postgres — minimal changes, better tooling, free tier |
| Alternative | PlanetScale / Railway | Keep MySQL, but lose Supabase auth + realtime features |

This plan uses **Supabase (PostgreSQL)**. All SQL syntax adjustments are noted where needed.

---

## 🔍 What's Missing in Your Current Database

Your Stage 5 schema has several gaps that need to be filled before building a real app:

### ❌ Missing Tables
| Missing Entity | Why It's Needed |
|---|---|
| `auth_user` | No password or session column on Driver — you hardcoded "123" for everyone |
| `admin` | No admin table — you hardcoded `admin@parking.com / 123` |
| `rate_plan` | Fees are in a stored function with magic numbers — no source of truth in DB |
| `notification` | System sends alerts (violations, confirmations) but nowhere to store them |
| `audit_log` | No record of who did what — needed for any real system |

### ❌ Missing Columns
| Table | Missing Column | Fix |
|---|---|---|
| `driver` | `password_hash`, `role` | Auth support |
| `driver` | `is_active` BOOLEAN | Soft delete / ban |
| `reservation` | `total_fee` DECIMAL | Store computed fee at booking time, not just at query time |
| `payment` | `status` ENUM('pending','paid','failed','refunded') | Track payment lifecycle |
| `payment` | `transaction_ref` VARCHAR | External payment gateway reference |
| `parking_zone` | `hourly_rate` DECIMAL | Move pricing out of stored functions |
| `parking_spot` | `floor_level` INT | Multi-level garages |
| `violation` | `paid` BOOLEAN | Track if penalty was paid |

### ❌ Schema Bugs to Fix
| Bug | Fix |
|---|---|
| `endt_time` typo in Reservation | Rename to `end_time` |
| Leading space in `` `Driver` `` and `` ` driver_id` `` | Remove spaces from table/column names |
| `reservation_id` in Reservation has no `AUTO_INCREMENT` | Add it |
| `available_spots` in Parking_Zone can drift out of sync | Replace with a computed view or trigger |
| `is_occupied` on Parking_Spot can drift out of sync | Same — compute from active reservations |

---

## 🗄️ Final Database Schema (8 Entities for FastAPI)

```sql
-- PostgreSQL (Supabase)

-- 1. Auth Users (Supabase handles auth, this links to driver/admin)
CREATE TABLE auth_profile (
    profile_id    SERIAL PRIMARY KEY,
    supabase_uid  UUID UNIQUE NOT NULL,   -- from Supabase Auth
    role          VARCHAR(10) NOT NULL CHECK (role IN ('driver','admin')),
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Driver
CREATE TABLE driver (
    driver_id         SERIAL PRIMARY KEY,
    profile_id        INT UNIQUE REFERENCES auth_profile(profile_id),
    full_name         VARCHAR(200) NOT NULL,
    phone_number      VARCHAR(20) NOT NULL,
    email             VARCHAR(100) UNIQUE NOT NULL,
    registration_date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_active         BOOLEAN DEFAULT TRUE
);

-- 3. Vehicle
CREATE TABLE vehicle (
    vehicle_id    SERIAL PRIMARY KEY,
    driver_id     INT NOT NULL REFERENCES driver(driver_id),
    plate_number  VARCHAR(20) UNIQUE NOT NULL,
    vehicle_type  VARCHAR(30) NOT NULL,
    color         VARCHAR(30)
);

-- 4. Parking Zone (with pricing)
CREATE TABLE parking_zone (
    zone_id              SERIAL PRIMARY KEY,
    zone_name            VARCHAR(50) UNIQUE NOT NULL,
    location_description VARCHAR(200),
    total_spots          INT NOT NULL,
    hourly_rate          DECIMAL(6,2) NOT NULL DEFAULT 10.00,
    ev_surcharge         DECIMAL(6,2) NOT NULL DEFAULT 5.00,
    disabled_discount    DECIMAL(4,2) NOT NULL DEFAULT 0.20  -- 20% off
);

-- 5. Parking Spot
CREATE TABLE parking_spot (
    spot_id      SERIAL PRIMARY KEY,
    zone_id      INT NOT NULL REFERENCES parking_zone(zone_id),
    spot_number  VARCHAR(10) UNIQUE NOT NULL,
    spot_type    VARCHAR(20) NOT NULL CHECK (spot_type IN ('regular','EV','disabled')),
    floor_level  INT NOT NULL DEFAULT 1
    -- is_occupied is a computed view, not stored here
);

-- 6. Reservation
CREATE TABLE reservation (
    reservation_id  SERIAL PRIMARY KEY,
    vehicle_id      INT NOT NULL REFERENCES vehicle(vehicle_id),
    spot_id         INT NOT NULL REFERENCES parking_spot(spot_id),
    start_time      TIMESTAMPTZ NOT NULL,
    end_time        TIMESTAMPTZ NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','completed','cancelled','violated')),
    total_fee       DECIMAL(10,2),           -- computed at booking time
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT no_overlap EXCLUDE USING gist (  -- PostgreSQL overlap exclusion
        spot_id WITH =,
        tstzrange(start_time, end_time) WITH &&
    ) WHERE (status = 'active')
);

-- 7. Payment
CREATE TABLE payment (
    payment_id       SERIAL PRIMARY KEY,
    reservation_id   INT NOT NULL REFERENCES reservation(reservation_id),
    amount_paid      DECIMAL(10,2) NOT NULL,
    payment_date     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    payment_method   VARCHAR(20) NOT NULL CHECK (payment_method IN ('card','mobile','cash')),
    status           VARCHAR(20) NOT NULL DEFAULT 'paid'
                     CHECK (status IN ('pending','paid','failed','refunded')),
    transaction_ref  VARCHAR(100)
);

-- 8. Violation
CREATE TABLE violation (
    violation_id    SERIAL PRIMARY KEY,
    reservation_id  INT NOT NULL REFERENCES reservation(reservation_id),
    violation_type  VARCHAR(50) NOT NULL,
    violation_time  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    penalty_amount  DECIMAL(10,2) NOT NULL,
    resolved        BOOLEAN NOT NULL DEFAULT FALSE,
    paid            BOOLEAN NOT NULL DEFAULT FALSE
);

-- 9. Notification (NEW)
CREATE TABLE notification (
    notification_id  SERIAL PRIMARY KEY,
    driver_id        INT NOT NULL REFERENCES driver(driver_id),
    type             VARCHAR(30) NOT NULL,   -- 'reservation','payment','violation','system'
    title            VARCHAR(100) NOT NULL,
    message          TEXT NOT NULL,
    is_read          BOOLEAN DEFAULT FALSE,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Computed view for spot availability
CREATE VIEW spot_availability AS
SELECT
    ps.*,
    pz.zone_name,
    pz.hourly_rate,
    NOT EXISTS (
        SELECT 1 FROM reservation r
        WHERE r.spot_id = ps.spot_id
          AND r.status = 'active'
          AND NOW() BETWEEN r.start_time AND r.end_time
    ) AS is_available
FROM parking_spot ps
JOIN parking_zone pz ON ps.zone_id = pz.zone_id;
```

**Entity count for FastAPI: 9 tables + 1 view** ✅

---

## 📁 Project Structure

```
cityparking/
├── backend/                    # FastAPI
│   ├── app/
│   │   ├── main.py             # App entry point, router registration
│   │   ├── config.py           # Settings (Supabase URL, JWT secret)
│   │   ├── database.py         # SQLAlchemy async engine
│   │   │
│   │   ├── models/             # M — SQLAlchemy ORM models (DB layer)
│   │   │   ├── driver.py
│   │   │   ├── vehicle.py
│   │   │   ├── parking_zone.py
│   │   │   ├── parking_spot.py
│   │   │   ├── reservation.py
│   │   │   ├── payment.py
│   │   │   ├── violation.py
│   │   │   └── notification.py
│   │   │
│   │   ├── schemas/            # Pydantic schemas (request/response shapes)
│   │   │   ├── driver.py
│   │   │   ├── vehicle.py
│   │   │   ├── reservation.py
│   │   │   ├── payment.py
│   │   │   ├── violation.py
│   │   │   └── notification.py
│   │   │
│   │   ├── services/           # Business logic layer
│   │   │   ├── auth_service.py
│   │   │   ├── reservation_service.py
│   │   │   ├── payment_service.py
│   │   │   ├── violation_service.py
│   │   │   └── notification_service.py
│   │   │
│   │   ├── routers/            # C — FastAPI routers (controllers)
│   │   │   ├── auth.py         # POST /auth/login, /auth/register
│   │   │   ├── drivers.py      # GET/POST /drivers
│   │   │   ├── vehicles.py     # GET/POST/DELETE /vehicles
│   │   │   ├── zones.py        # GET /zones, GET /zones/{id}/spots
│   │   │   ├── spots.py        # GET /spots/available
│   │   │   ├── reservations.py # Full CRUD + cancel
│   │   │   ├── payments.py     # POST /payments
│   │   │   ├── violations.py   # GET/POST /violations
│   │   │   └── admin.py        # Admin-only routes
│   │   │
│   │   └── dependencies/
│   │       ├── auth.py         # JWT token verification dep
│   │       └── permissions.py  # Role-based access (driver vs admin)
│   │
│   ├── alembic/                # DB migrations
│   ├── requirements.txt
│   └── .env
│
└── frontend/                   # React + Vite
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   │
    │   ├── api/                # Axios API client layer
    │   │   ├── client.js       # Base axios instance with auth headers
    │   │   ├── reservations.js
    │   │   ├── zones.js
    │   │   ├── payments.js
    │   │   └── violations.js
    │   │
    │   ├── pages/              # V — Route-level page components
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
    │   │       ├── ZoneManager.jsx
    │   │       └── AllViolations.jsx
    │   │
    │   ├── components/         # Reusable UI components
    │   │   ├── layout/
    │   │   │   ├── Sidebar.jsx
    │   │   │   └── Navbar.jsx
    │   │   ├── ReservationCard.jsx
    │   │   ├── SpotPicker.jsx
    │   │   ├── PaymentModal.jsx
    │   │   ├── ViolationBadge.jsx
    │   │   └── ZoneCard.jsx
    │   │
    │   ├── store/              # Zustand global state
    │   │   ├── authStore.js
    │   │   └── reservationStore.js
    │   │
    │   └── hooks/              # Custom React hooks
    │       ├── useAuth.js
    │       ├── useReservations.js
    │       └── useZones.js
    │
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 🔗 API Endpoints (FastAPI Routers)

### Auth — `/api/auth`
| Method | Path | Description | Access |
|---|---|---|---|
| POST | `/auth/register` | Register new driver | Public |
| POST | `/auth/login` | Login, get JWT token | Public |
| POST | `/auth/logout` | Invalidate token | Auth |
| GET | `/auth/me` | Get current user profile | Auth |

### Drivers — `/api/drivers`
| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/drivers` | List all drivers | Admin |
| GET | `/drivers/{id}` | Get driver by ID | Admin/Self |
| PUT | `/drivers/{id}` | Update driver info | Admin/Self |
| DELETE | `/drivers/{id}` | Deactivate driver | Admin |

### Vehicles — `/api/vehicles`
| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/vehicles/my` | Get my vehicles | Driver |
| POST | `/vehicles` | Add new vehicle | Driver/Admin |
| DELETE | `/vehicles/{id}` | Remove vehicle | Driver/Admin |

### Zones & Spots — `/api/zones`, `/api/spots`
| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/zones` | List all zones with availability | Public |
| GET | `/zones/{id}/spots` | Get spots in a zone | Auth |
| GET | `/spots/available` | `?zone_id=X&start=...&end=...` | Auth |

### Reservations — `/api/reservations`
| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/reservations/my` | Get driver's reservations | Driver |
| GET | `/reservations` | Get all reservations | Admin |
| POST | `/reservations` | Create reservation (conflict check + fee calc) | Driver |
| PUT | `/reservations/{id}/cancel` | Cancel reservation | Driver/Admin |
| GET | `/reservations/{id}/fee` | Preview fee before booking | Auth |

### Payments — `/api/payments`
| Method | Path | Description | Access |
|---|---|---|---|
| POST | `/payments` | Pay for a reservation | Driver |
| GET | `/payments/my` | Get payment history | Driver |
| GET | `/payments` | All payments | Admin |

### Violations — `/api/violations`
| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/violations/my` | Get my violations | Driver |
| GET | `/violations` | All violations | Admin |
| POST | `/violations` | Assign violation to reservation | Admin |
| PUT | `/violations/{id}/resolve` | Mark as resolved | Admin |

### Notifications — `/api/notifications`
| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/notifications/my` | Get my notifications | Driver |
| PUT | `/notifications/{id}/read` | Mark as read | Driver |

### Admin Stats — `/api/admin`
| Method | Path | Description | Access |
|---|---|---|---|
| GET | `/admin/stats` | Dashboard KPIs (total revenue, active reservations, violation rate) | Admin |
| GET | `/admin/zone-report` | Avg fee, occupancy per zone | Admin |

---

## 🛠️ Tech Stack & Libraries

### Backend (`backend/requirements.txt`)
```
fastapi==0.115.0
uvicorn[standard]==0.30.0
sqlalchemy[asyncio]==2.0.36
asyncpg==0.29.0          # PostgreSQL async driver
alembic==1.13.3          # DB migrations
pydantic[email]==2.9.0
pydantic-settings==2.5.0
python-jose[cryptography] # JWT
passlib[bcrypt]           # Password hashing
python-multipart          # Form data
httpx                     # For testing
pytest-asyncio            # Async tests
```

### Frontend
```bash
npm create vite@latest frontend -- --template react
npm install axios react-router-dom zustand
npm install @tanstack/react-query     # Server state management
npm install react-hot-toast           # Toast notifications
npm install date-fns                  # Date formatting
npm install tailwindcss @tailwindcss/vite  # Styling
```

---

## 🏗️ Build Phases

### Phase 1 — Foundation (Week 1)
- [ ] Supabase project setup → copy PostgreSQL connection string
- [ ] Run migration SQL in Supabase SQL editor
- [ ] FastAPI project scaffold + database.py connected to Supabase
- [ ] SQLAlchemy models for all 9 tables
- [ ] Alembic migrations configured
- [ ] React + Vite scaffold with Tailwind + React Router

### Phase 2 — Auth (Week 1–2)
- [ ] `POST /auth/register` — hash password with bcrypt, create driver + auth_profile
- [ ] `POST /auth/login` — verify hash, issue JWT (python-jose)
- [ ] Auth dependency (`get_current_user`) injected into protected routes
- [ ] Role-based permission dependency (`require_admin`, `require_driver`)
- [ ] Frontend: Login/Register pages + authStore (Zustand) + axios interceptor for JWT header

### Phase 3 — Core Booking Flow (Week 2–3)
- [ ] Zones endpoint (with computed available spots from view)
- [ ] Spot availability check: `GET /spots/available?zone_id=X&start=...&end=...`
- [ ] Reservation creation with overlap check (Postgres `&&` range operator)
- [ ] Fee calculation service: `hours × zone.hourly_rate × spot_type_multiplier`
- [ ] Cancel reservation with spot release
- [ ] Frontend: ParkingZones page → SpotPicker modal → Reservation confirmation

### Phase 4 — Payments & Violations (Week 3)
- [ ] Payment service: validate reservation is active, insert payment, mark reservation 'completed'
- [ ] Violation service: admin creates violation tied to reservation_id
- [ ] Notification service: auto-create notification on reservation, payment, violation
- [ ] Frontend: PaymentModal, ViolationsPage, NotificationBell component

### Phase 5 — Admin Dashboard (Week 4)
- [ ] Admin stats endpoint (revenue aggregate, occupancy %, violation rate)
- [ ] Zone manager CRUD
- [ ] All reservations table with filters
- [ ] Assign violation form
- [ ] Frontend: AdminDashboard with KPI cards + charts (Recharts)

### Phase 6 — Polish & Deploy (Week 4)
- [ ] Error handling middleware (FastAPI exception handlers)
- [ ] Input validation tightening (Pydantic validators)
- [ ] CORS configuration for production
- [ ] Environment variables audit
- [ ] Deploy backend: **Railway** or **Render** (free tier, connects to Supabase)
- [ ] Deploy frontend: **Vercel** (free, perfect for Vite)

---

## 🔐 Auth Flow

```
Driver registers → password bcrypt-hashed → stored in driver.password_hash
                 → auth_profile row created (role='driver')

Driver logs in  → bcrypt verify → JWT issued (payload: driver_id, role, exp)
                → frontend stores JWT in memory (NOT localStorage — XSS risk)
                → axios interceptor attaches: Authorization: Bearer <token>

Admin logs in   → same flow, role='admin' in JWT payload
                → protected routes check role via require_admin() dependency
```

---

## 💡 Key Business Logic (Service Layer)

### `reservation_service.py`
```python
async def create_reservation(vehicle_id, spot_id, start_time, end_time, db):
    # 1. Check spot exists and get zone hourly_rate
    # 2. Check time overlap using Postgres range overlap (no manual SQL needed)
    # 3. Compute fee: hours × rate × type_multiplier
    # 4. INSERT reservation with total_fee
    # 5. Trigger notification to driver
    # 6. Return reservation object
```

### `payment_service.py`
```python
async def process_payment(reservation_id, amount, method, driver_id, db):
    # 1. Fetch reservation, verify it belongs to this driver
    # 2. Verify status == 'active'
    # 3. Verify amount matches reservation.total_fee
    # 4. INSERT payment record
    # 5. UPDATE reservation status → 'completed'
    # 6. Trigger 'payment_confirmed' notification
```

### Fee Calculation Formula
```python
def calculate_fee(hours: float, zone: ParkingZone, spot_type: str) -> Decimal:
    base = Decimal(str(hours)) * zone.hourly_rate
    if spot_type == 'EV':
        base += zone.ev_surcharge * Decimal(str(hours))
    elif spot_type == 'disabled':
        base *= (1 - zone.disabled_discount)
    return base.quantize(Decimal('0.01'))
```

---

## 🚀 Environment Variables

### Backend `.env`
```env
DATABASE_URL=postgresql+asyncpg://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres
JWT_SECRET=your-random-secret-here
JWT_EXPIRE_MINUTES=1440
ENVIRONMENT=development
```

### Frontend `.env`
```env
VITE_API_BASE_URL=http://localhost:8000/api
```

---

## 📋 Quick Start Commands

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend
npm install
npm run dev   # → http://localhost:5173
```

---

## 🔮 Nice-to-Have (Post-MVP)
- Supabase Realtime → live spot availability updates (WebSocket)
- QR code generation per reservation for on-site validation
- Stripe integration for real card payments
- Email notifications via Supabase Edge Functions
- Map view of zones (Leaflet.js / Google Maps)
- Export reports as CSV (admin)
