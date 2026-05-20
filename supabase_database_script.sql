-- =============================================================================
-- CityParking - Complete Database Setup Script for Supabase
-- =============================================================================
-- Run this ENTIRE script in the Supabase SQL Editor on a NEW project.
-- It will create all tables, indexes, constraints, and seed data.
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 0. Enable required extensions
-- ─────────────────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "btree_gist";   -- needed for tstzrange overlap exclusion

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. DRIVER table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE driver (
    driver_id    SERIAL       PRIMARY KEY,
    full_name    VARCHAR(200) NOT NULL,
    email        VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(200) NOT NULL,
    registration_date DATE    NOT NULL DEFAULT CURRENT_DATE,
    is_active    BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_driver_email ON driver (email);

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. DRIVER_PHONE table  (composite PK: driver_id + phone_number)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE driver_phone (
    driver_id    INTEGER      NOT NULL REFERENCES driver (driver_id) ON DELETE CASCADE,
    phone_number VARCHAR(20)  NOT NULL,
    phone_type   VARCHAR(20)  DEFAULT 'mobile',
    PRIMARY KEY (driver_id, phone_number)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. ADMIN table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE admin (
    admin_id     SERIAL       PRIMARY KEY,
    full_name    VARCHAR(200) NOT NULL,
    email        VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(200) NOT NULL
);

CREATE INDEX idx_admin_email ON admin (email);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. VEHICLE table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE vehicle (
    vehicle_id   SERIAL       PRIMARY KEY,
    driver_id    INTEGER      NOT NULL REFERENCES driver (driver_id) ON DELETE CASCADE,
    plate_number VARCHAR(20)  NOT NULL UNIQUE,
    vehicle_type VARCHAR(30)  NOT NULL,
    color        VARCHAR(30)
);

CREATE INDEX idx_vehicle_driver ON vehicle (driver_id);
CREATE INDEX idx_vehicle_plate  ON vehicle (plate_number);

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. PARKING_ZONE table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE parking_zone (
    zone_id              SERIAL        PRIMARY KEY,
    zone_name            VARCHAR(50)   NOT NULL UNIQUE,
    location_description VARCHAR(200),
    total_spots          INTEGER       NOT NULL,
    hourly_rate          NUMERIC(6,2)  NOT NULL DEFAULT 10.00,
    ev_surcharge         NUMERIC(6,2)  NOT NULL DEFAULT 5.00,
    disabled_discount    NUMERIC(4,2)  NOT NULL DEFAULT 0.20
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. PARKING_SPOT table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE parking_spot (
    spot_id      SERIAL       PRIMARY KEY,
    zone_id      INTEGER      NOT NULL REFERENCES parking_zone (zone_id) ON DELETE CASCADE,
    spot_number  VARCHAR(10)  NOT NULL UNIQUE,
    spot_type    VARCHAR(20)  NOT NULL CHECK (spot_type IN ('regular', 'EV', 'disabled')),
    floor_level  INTEGER      NOT NULL DEFAULT 1
);

CREATE INDEX idx_spot_zone ON parking_spot (zone_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. RESERVATION table
-- ─────────────────────────────────────────────────────────────────────────────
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

CREATE INDEX idx_reservation_vehicle ON reservation (vehicle_id);
CREATE INDEX idx_reservation_spot    ON reservation (spot_id);
CREATE INDEX idx_reservation_status  ON reservation (status);

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. PAYMENT table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE payment (
    payment_id     SERIAL        PRIMARY KEY,
    reservation_id INTEGER       NOT NULL REFERENCES reservation (reservation_id) ON DELETE CASCADE,
    amount_paid    NUMERIC(10,2) NOT NULL,
    payment_date   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    payment_method VARCHAR(20)   NOT NULL CHECK (payment_method IN ('card', 'mobile', 'cash')),
    status         VARCHAR(20)   NOT NULL DEFAULT 'paid'
                                 CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
    transaction_ref VARCHAR(100)
);

CREATE INDEX idx_payment_reservation ON payment (reservation_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. VIOLATION table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE violation (
    violation_id   SERIAL        PRIMARY KEY,
    reservation_id INTEGER       NOT NULL REFERENCES reservation (reservation_id) ON DELETE CASCADE,
    violation_type VARCHAR(50)   NOT NULL,
    violation_time TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    penalty_amount NUMERIC(10,2) NOT NULL,
    resolved       BOOLEAN       NOT NULL DEFAULT FALSE,
    paid           BOOLEAN       NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_violation_reservation ON violation (reservation_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. NOTIFICATION table
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE notification (
    notification_id SERIAL       PRIMARY KEY,
    driver_id       INTEGER      NOT NULL REFERENCES driver (driver_id) ON DELETE CASCADE,
    type            VARCHAR(30)  NOT NULL CHECK (type IN ('reservation', 'payment', 'violation', 'system')),
    title           VARCHAR(100) NOT NULL,
    message         TEXT         NOT NULL,
    is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notification_driver ON notification (driver_id);
CREATE INDEX idx_notification_read   ON notification (is_read);

-- =============================================================================
-- SEED DATA — Sample data to test your app immediately
-- =============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- Seed Admin  (password: admin123)
-- bcrypt hash for "admin123"
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO admin (full_name, email, password_hash) VALUES
('System Admin', 'admin@cityparking.com',
 '$2b$12$LJ3m4ys3YBxWxkLP3MTKaeQxJgR5M1R1vFLBHNDAjp9JKkOFyY3/S');

-- ─────────────────────────────────────────────────────────────────────────────
-- Seed Parking Zones
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO parking_zone (zone_name, location_description, total_spots, hourly_rate, ev_surcharge, disabled_discount) VALUES
('Zone A - Downtown',    'Main street, city center',           20, 15.00, 5.00, 0.20),
('Zone B - Mall',        'Shopping mall underground parking',  30, 10.00, 5.00, 0.25),
('Zone C - University',  'Near the university campus',         15, 8.00,  3.00, 0.30),
('Zone D - Airport',     'Airport long-term parking',          40, 20.00, 8.00, 0.15);

-- ─────────────────────────────────────────────────────────────────────────────
-- Seed Parking Spots (5 per zone for testing)
-- ─────────────────────────────────────────────────────────────────────────────
-- Zone A (zone_id = 1)
INSERT INTO parking_spot (zone_id, spot_number, spot_type, floor_level) VALUES
(1, 'A-001', 'regular',  1),
(1, 'A-002', 'regular',  1),
(1, 'A-003', 'EV',       1),
(1, 'A-004', 'disabled', 1),
(1, 'A-005', 'regular',  2);

-- Zone B (zone_id = 2)
INSERT INTO parking_spot (zone_id, spot_number, spot_type, floor_level) VALUES
(2, 'B-001', 'regular',  -1),
(2, 'B-002', 'regular',  -1),
(2, 'B-003', 'EV',       -1),
(2, 'B-004', 'disabled', -1),
(2, 'B-005', 'regular',  -2);

-- Zone C (zone_id = 3)
INSERT INTO parking_spot (zone_id, spot_number, spot_type, floor_level) VALUES
(3, 'C-001', 'regular',  1),
(3, 'C-002', 'regular',  1),
(3, 'C-003', 'EV',       1),
(3, 'C-004', 'disabled', 1),
(3, 'C-005', 'regular',  1);

-- Zone D (zone_id = 4)
INSERT INTO parking_spot (zone_id, spot_number, spot_type, floor_level) VALUES
(4, 'D-001', 'regular',  1),
(4, 'D-002', 'regular',  1),
(4, 'D-003', 'EV',       1),
(4, 'D-004', 'disabled', 1),
(4, 'D-005', 'regular',  2);

-- ─────────────────────────────────────────────────────────────────────────────
-- Seed a test driver  (password: test123)
-- bcrypt hash for "test123"
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO driver (full_name, email, password_hash) VALUES
('Test Driver', 'test@cityparking.com',
 '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Phone for test driver
INSERT INTO driver_phone (driver_id, phone_number, phone_type) VALUES
(1, '+213555123456', 'mobile');

-- Vehicle for test driver
INSERT INTO vehicle (driver_id, plate_number, vehicle_type, color) VALUES
(1, '12345-100-16', 'sedan', 'white');

-- ─────────────────────────────────────────────────────────────────────────────
-- Welcome notification for test driver
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO notification (driver_id, type, title, message) VALUES
(1, 'system', 'Welcome to CityParking!', 'Your account has been created. You can now reserve parking spots.');

-- =============================================================================
-- DONE! Your database is ready.
-- =============================================================================
-- 
-- TABLES CREATED:
--   1. driver          - Registered drivers
--   2. driver_phone    - Driver phone numbers (composite PK)
--   3. admin           - Admin accounts
--   4. vehicle         - Vehicles linked to drivers
--   5. parking_zone    - Parking zones with pricing
--   6. parking_spot    - Individual spots in zones
--   7. reservation     - Spot reservations with overlap prevention
--   8. payment         - Payment records
--   9. violation       - Parking violations
--  10. notification    - Driver notifications
--
-- SEED ACCOUNTS:
--   Admin:  admin@cityparking.com / admin123
--   Driver: test@cityparking.com  / test123
--
-- NEXT STEP:
--   Copy the new Supabase connection string and update your backend/.env file:
--   DATABASE_URL="postgresql+asyncpg://postgres.[REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres"
-- =============================================================================
