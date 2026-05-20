# CityParking SYS - Technical Implementation & Code Report

This document provides a deep dive into the technical implementation of the CityParking system. It highlights the most critical code segments that power the application's core logic, security, and data integrity.

---

## 1. Database Level: Overlap Prevention (Supabase / PostgreSQL)

One of the most complex challenges in a booking system is preventing double-booking (race conditions). We handle this at the absolute lowest level—the database—using PostgreSQL's `EXCLUDE` constraint with range types.

### Code Implementation (SQL)
```sql
CREATE EXTENSION IF NOT EXISTS "btree_gist";

CREATE TABLE reservation (
    reservation_id SERIAL          PRIMARY KEY,
    vehicle_id     INTEGER         NOT NULL REFERENCES vehicle (vehicle_id) ON DELETE CASCADE,
    spot_id        INTEGER         NOT NULL REFERENCES parking_spot (spot_id) ON DELETE CASCADE,
    start_time     TIMESTAMPTZ     NOT NULL,
    end_time       TIMESTAMPTZ     NOT NULL,
    status         VARCHAR(20)     NOT NULL DEFAULT 'active'
                                   CHECK (status IN ('active', 'completed', 'cancelled', 'violated')),
    total_fee      NUMERIC(10,2),
    created_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- Prevent overlapping active reservations on the same spot
    EXCLUDE USING gist (
        spot_id WITH =,
        tstzrange(start_time, end_time) WITH &&
    ) WHERE (status = 'active')
);
```

### Technical Explanation
- `tstzrange(start_time, end_time)` creates a time block.
- `WITH &&` checks if two time blocks overlap.
- `WHERE (status = 'active')` ensures we only check active reservations (cancelled ones can be overwritten).
- **Result:** If two users try to book Spot A at the exact same millisecond, the database engine guarantees one will fail, throwing an error that the backend catches.

---

## 2. Backend Level: Authentication & Dependency Injection (FastAPI)

FastAPI's dependency injection system is used to secure routes. We use JWT (JSON Web Tokens) to verify users statelessly.

### Code Implementation (Python / FastAPI)
```python
# app/dependencies/auth.py
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.config import settings
from app.models.driver import Driver

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # Decode the token using the secret key
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        user_id: str = payload.get("sub")
        role: str = payload.get("role")
        if user_id is None or role is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    return {"user_id": int(user_id), "role": role}

async def get_current_driver(user_data: dict = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if user_data["role"] != "driver":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized as driver")
        
    # Fetch driver from database to ensure they are still active
    result = await db.execute(select(Driver).where(Driver.driver_id == user_data["user_id"]))
    driver = result.scalar_one_or_none()
    
    if driver is None or not driver.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Driver account is inactive")
        
    return driver
```

### Route Usage Example
```python
# app/routers/vehicles.py
@router.post("/", response_model=VehicleResponse)
async def add_vehicle(
    vehicle_data: VehicleCreate, 
    current_driver: Driver = Depends(get_current_driver), # Secures the route!
    db: AsyncSession = Depends(get_db)
):
    # Route logic here... current_driver is automatically populated.
```

### Technical Explanation
By defining `Depends(get_current_driver)`, FastAPI automatically intercepts the request, extracts the `Authorization: Bearer <token>` header, decodes the JWT, verifies the user exists in the database, and passes the `Driver` object to the function. If the token is invalid, it returns a `401 Unauthorized` before the route code even runs.

---

## 3. Frontend Level: API Integration & Global State

The frontend needs to automatically attach the JWT to every request and handle automatic logouts if the token expires. This is done using Axios interceptors and Zustand.

### Code Implementation (TypeScript / Axios + Zustand)
```typescript
# lib/api-client.ts
import axios from "axios";
import { useAuthStore } from "./auth-store";

export const api = axios.create({
  baseURL: "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    // Read the token from the Zustand global store
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle global errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid -> force logout globally
      useAuthStore.getState().logout();
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);
```

### Technical Explanation
Instead of manually adding the `Authorization` header to every `fetch` call in the components, we configured a global Axios instance (`api`). 
- **Request Interceptor:** Runs *before* the request is sent, injecting the JWT.
- **Response Interceptor:** Runs *after* the response is received. If the backend says the token is expired (`401`), it triggers a global logout and redirects to the login screen, ensuring a seamless user experience without broken UI states.

---

## 4. Full-Stack Data Flow: Making a Reservation

Here is the exact flow of data when a user clicks "Confirm Reservation":

1. **Frontend (React Component):** `createReservation` is called in `parking-store.tsx`.
2. **Frontend (Axios):** Sends a `POST /api/reservations/` request containing `{ vehicle_id, spot_id, start_time, end_time }`. The interceptor attaches the JWT.
3. **Backend (FastAPI Router):** The `/api/reservations/` route receives the request. The `get_current_driver` dependency decodes the JWT and confirms the user.
4. **Backend (Service Logic):** `reservation_service.py` executes:
   - Validates that `start_time` is before `end_time`.
   - Checks the database for the `spot_id` to get the `hourly_rate`.
   - Executes a raw SQL query using `tstzrange` overlap checking to ensure the spot is free.
   - Calculates the `total_fee` based on duration and spot type (e.g., adding an EV surcharge).
5. **Database (Supabase):** The SQLAlchemy ORM issues an `INSERT` command. The PostgreSQL database evaluates the `EXCLUDE USING gist` constraint. If successful, the record is written.
6. **Backend (Response):** Returns the newly created reservation object as JSON.
7. **Frontend (State Update):** The React context adds the new reservation to the `reservations` array and updates the specific spot's status to `"reserved"` on the visual map, triggering a UI re-render.
