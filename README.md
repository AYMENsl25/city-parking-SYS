# 🚗 CityParking SYS

A full-stack Smart Parking Management System designed to simplify urban parking operations through real-time parking spot management, reservation handling, payment processing, violation tracking, and administrative monitoring.

Built using **FastAPI**, **React**, **PostgreSQL (Supabase)**, and a modern **MVC-inspired architecture**, CityParking SYS provides a complete solution for both drivers and parking administrators.

---

## 📖 Overview

CityParking SYS is a web-based parking management platform that allows drivers to reserve parking spots, manage vehicles, pay parking fees, receive notifications, and monitor parking violations.

The system also provides an administrative dashboard for managing users, reservations, violations, parking occupancy, and revenue analytics.

The application follows a modern API-driven MVC architecture where:

- FastAPI handles business logic and API endpoints
- React provides the user interface
- PostgreSQL (Supabase) stores and manages data
- JWT Authentication secures access control

---

## ✨ Features

### 👤 Driver Features

- Secure User Registration & Login
- JWT Authentication
- Vehicle Management
- Browse Parking Zones
- View Available Parking Spots
- Create Reservations
- Cancel Reservations
- Fee Preview Before Booking
- Payment Management
- Notification Center
- Violation Tracking

### 🛠️ Admin Features

- Driver Management
- Reservation Monitoring
- Violation Management
- Violation Resolution
- Revenue Reports
- Occupancy Analytics
- Zone Performance Reports
- Administrative Dashboard

---

## 🏗️ System Architecture

```text
Frontend (React + Vite)
        │
        ▼
REST API Requests
        │
        ▼
Backend (FastAPI)
├── Controllers (Routers)
├── Services (Business Logic)
└── Models (SQLAlchemy ORM)
        │
        ▼
PostgreSQL Database (Supabase)
```

### MVC Structure

#### Model
- SQLAlchemy ORM Models
- Database Relationships
- Data Persistence Layer

#### Controller
- FastAPI Routers
- API Endpoints
- Request Handling

#### Service Layer
- Reservation Logic
- Payment Processing
- Fee Calculation
- Validation Rules
- Notification Handling

#### View
- React Components
- Dashboard Interfaces
- Reservation Pages
- Administrative Panels

---

## 🗄️ Database Design

The database is designed according to **Fourth Normal Form (4NF)** principles.

### Main Tables

| Table | Description |
|---------|------------|
| Driver | Registered users |
| Driver Phone | Driver contact information |
| Vehicle | Driver vehicles |
| Parking Zone | Parking locations |
| Parking Spot | Individual parking spaces |
| Reservation | Booking records |
| Payment | Payment transactions |
| Violation | Parking violations |
| Admin | System administrators |
| Notification | User notifications |

### Database Views

- Spot Availability
- Zone Summary
- Driver Reservation Summary
- Active Violations

### Database Triggers

- Automatic Spot Occupancy Updates
- Reservation Status Synchronization
- Automatic Violation Processing

### Stored Procedures & Functions

- Dynamic Parking Fee Calculation

---

## 🔐 Authentication & Security

- JWT Authentication
- Password Hashing using BCrypt
- Role-Based Access Control
- Protected API Endpoints
- Environment Variable Protection
- Session Authorization

---

## 🛠️ Tech Stack

### Backend

- FastAPI
- SQLAlchemy
- PostgreSQL
- Supabase
- AsyncPG
- Pydantic
- Python-JOSE
- Passlib (BCrypt)

### Frontend

- React
- Vite
- React Router
- Axios
- Zustand
- React Query
- Tailwind CSS
- React Hot Toast

### Database

- PostgreSQL
- Supabase

---

## 📁 Project Structure

```bash
city-parking-SYS/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── dependencies/
│   │   └── main.py
│   │
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── store/
│   │   └── hooks/
│
└── README.md
```

---

## 🔌 API Modules

### Authentication

```http
POST /auth/register
POST /auth/login
GET  /auth/me
```

### Vehicles

```http
GET    /vehicles/my
POST   /vehicles
DELETE /vehicles/{id}
```

### Parking Zones

```http
GET /zones
GET /zones/{id}/spots
GET /zones/{id}/available
```

### Reservations

```http
GET  /reservations/my
POST /reservations
PUT  /reservations/{id}/cancel
GET  /reservations/fee-preview
```

### Payments

```http
POST /payments
GET  /payments/my
```

### Violations

```http
GET  /violations/my
POST /violations
PUT  /violations/{id}/resolve
```

### Notifications

```http
GET /notifications/my
PUT /notifications/{id}/read
```

---

## 📈 Key Business Rules

- No overlapping reservations for the same parking spot.
- Parking fees are calculated automatically.
- Spot occupancy updates automatically.
- Only reservation owners can cancel reservations.
- Violations automatically update reservation status.
- Admin-only access to management features.
- Reservation payments require active reservations.

---

## 🚀 Installation

### Clone Repository

```bash
git clone https://github.com/AYMENsl25/city-parking-SYS.git

cd city-parking-SYS
```

### Backend Setup

```bash
cd backend

python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file:

```env
DATABASE_URL=your_database_url
SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

### Frontend Setup

```bash
cd frontend

npm install
```

---

## ▶️ Running the Project

### Start Backend

```bash
cd backend

uvicorn app.main:app --reload --port 8000
```

Backend URL:

```text
http://localhost:8000
```

Swagger Documentation:

```text
http://localhost:8000/docs
```

### Start Frontend

```bash
cd frontend

npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

---

## 🎯 Project Highlights

- Full-Stack Web Application
- MVC-Based Architecture
- RESTful API Design
- JWT Authentication
- PostgreSQL Database Design
- 4NF Database Normalization
- Automated Fee Calculation
- Reservation & Payment Management
- Violation Tracking System
- Administrative Analytics Dashboard

---

## 🔮 Future Improvements

- Backend Deployment (Railway)
- Frontend Deployment (Vercel)
- Payment Gateway Integration
- Email Notifications
- WebSocket-Based Live Updates
- Mobile Application
- Advanced Analytics Dashboard
- Multi-City Support

---

## 👨‍💻 Author

**Aymen**

Computer Engineering Student  
AI & Software Engineering Enthusiast

GitHub: https://github.com/AYMENsl25

---

⭐ If you found this project useful, consider giving it a star!
