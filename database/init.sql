-- ============================================================
-- DB SCHEMA: Biglietteria Distribuita (Distributed Ticketing)
-- ============================================================

-- Drop tables if they exist (for easy resetting)
DROP TABLE IF EXISTS tickets CASCADE;
DROP TABLE IF EXISTS seat_locks CASCADE;
DROP TABLE IF EXISTS seats CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. USERS TABLE
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. EVENTS TABLE
CREATE TABLE events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    capacity INT NOT NULL CHECK (capacity > 0),
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_event_times CHECK (start_time < end_time)
);

-- 3. SEATS TABLE
CREATE TABLE seats (
    id SERIAL PRIMARY KEY,
    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    row_label VARCHAR(5) NOT NULL,
    seat_number INT NOT NULL,
    status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'locked', 'reserved')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_event_seat UNIQUE (event_id, row_label, seat_number)
);

-- 4. SEAT LOCKS TABLE (for temporary holding during purchase)
CREATE TABLE seat_locks (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    seat_id INT NOT NULL UNIQUE REFERENCES seats(id) ON DELETE CASCADE, -- Unique constraint ensures a seat can only be locked once
    locked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    CONSTRAINT chk_lock_time CHECK (locked_at < expires_at)
);

-- 5. TICKETS TABLE
CREATE TABLE tickets (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    seat_id INT NOT NULL UNIQUE REFERENCES seats(id) ON DELETE RESTRICT, -- Unique constraint ensures a seat is never sold twice
    holder_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'used', 'cancelled')),
    qr_code VARCHAR(255) UNIQUE NOT NULL,
    tx_hash VARCHAR(66) DEFAULT NULL, -- Transaction hash on blockchain (e.g. 0x...)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- INDEXES FOR PERFORMANCE & LOOKUPS
-- ============================================================
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_events_times ON events(start_time, end_time);
CREATE INDEX idx_seats_event ON seats(event_id);
CREATE INDEX idx_seat_locks_expiry ON seat_locks(expires_at);
CREATE INDEX idx_tickets_user ON tickets(user_id);
CREATE INDEX idx_tickets_event ON tickets(event_id);

-- ============================================================
-- TRIGGERS & FUNCTIONS
-- ============================================================

-- Auto-generate seats for a new event when it is created.
-- Divides seats into rows of 10 (e.g., Capacity 50 -> Rows A, B, C, D, E with 10 seats each)
CREATE OR REPLACE FUNCTION generate_event_seats()
RETURNS TRIGGER AS $$
DECLARE
    row_num INT := 1;
    seat_in_row INT;
    row_char VARCHAR(5);
    total_inserted INT := 0;
BEGIN
    WHILE total_inserted < NEW.capacity LOOP
        -- Calculate row letter (A, B, ... Z, AA, AB ...)
        IF row_num <= 26 THEN
            row_char := CHR(65 + row_num - 1);
        ELSE
            row_char := CHR(65 + ((row_num - 1) / 26) - 1) || CHR(65 + ((row_num - 1) % 26));
        END IF;

        -- Insert up to 10 seats per row
        FOR seat_in_row IN 1..10 LOOP
            IF total_inserted < NEW.capacity THEN
                INSERT INTO seats (event_id, row_label, seat_number, status)
                VALUES (NEW.id, row_char, seat_in_row, 'available');
                total_inserted := total_inserted + 1;
            ELSE
                EXIT;
            END IF;
        END LOOP;
        
        row_num := row_num + 1;
    END LOOP;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_event_seats
AFTER INSERT ON events
FOR EACH ROW
EXECUTE FUNCTION generate_event_seats();
