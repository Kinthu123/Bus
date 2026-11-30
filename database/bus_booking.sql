-- =====================================================================
-- Bus Ticket Booking System (DIT205) : database schema and seed data
-- Spec: docs/specs/0002-data-model.md
--
-- Local (XAMPP):  phpMyAdmin > Import > choose this file > Go
-- Cloud (TiDB):   paste into the TiDB Cloud SQL editor and run
--
-- WARNING: importing again DROPS the bus_booking database and recreates it.
-- Works on MariaDB 10.4 (XAMPP) and TiDB Cloud (MySQL 8 compatible).
-- =====================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00'; -- Bangkok time for CURRENT_TIMESTAMP and CURDATE()

DROP DATABASE IF EXISTS bus_booking;
CREATE DATABASE bus_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bus_booking;

-- ---------------------------------------------------------------------
-- users: staff accounts (Admin, Ticket Seller) and Customer accounts (spec 0005)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('admin','seller','customer') NOT NULL DEFAULT 'seller',
  phone         VARCHAR(20) NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- buses: seats are numbered 1..seat_count (no seats table)
-- ---------------------------------------------------------------------
CREATE TABLE buses (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  plate_number VARCHAR(20) NOT NULL,
  bus_name     VARCHAR(100) NOT NULL,
  bus_type     ENUM('Standard','VIP','Sleeper') NOT NULL DEFAULT 'Standard',
  seat_count   SMALLINT UNSIGNED NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_buses_plate (plate_number),
  CONSTRAINT chk_buses_seat_count CHECK (seat_count BETWEEN 1 AND 60)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- routes: origin to destination with a base fare (baht)
-- ---------------------------------------------------------------------
CREATE TABLE routes (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  origin      VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  distance_km DECIMAL(7,1) NULL,
  base_fare   DECIMAL(10,2) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_routes_origin_destination (origin, destination),
  CONSTRAINT chk_routes_fare CHECK (base_fare >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- schedules: one trip = a bus on a route at a departure time
-- ---------------------------------------------------------------------
CREATE TABLE schedules (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  bus_id       INT UNSIGNED NOT NULL,
  route_id     INT UNSIGNED NOT NULL,
  departure_at DATETIME NOT NULL,
  arrival_at   DATETIME NULL,
  fare         DECIMAL(10,2) NOT NULL,
  status       ENUM('scheduled','cancelled') NOT NULL DEFAULT 'scheduled',
  created_by   INT UNSIGNED NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_schedules_route_departure (route_id, departure_at),
  KEY idx_schedules_bus_departure (bus_id, departure_at),
  KEY idx_schedules_created_by (created_by),
  CONSTRAINT fk_schedules_bus     FOREIGN KEY (bus_id)     REFERENCES buses (id)  ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_route   FOREIGN KEY (route_id)   REFERENCES routes (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_creator FOREIGN KEY (created_by) REFERENCES users (id)  ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_schedules_fare CHECK (fare >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- bookings: one seat on one schedule for one passenger.
-- Counter sale: seller_id set. Online sale: customer_id set, seller_id NULL (spec 0005).
-- The unique key (schedule_id, seat_number) makes double booking impossible across both channels.
-- ---------------------------------------------------------------------
CREATE TABLE bookings (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_code   VARCHAR(30) NULL,
  schedule_id    INT UNSIGNED NOT NULL,
  seat_number    SMALLINT UNSIGNED NOT NULL,
  customer_name  VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  customer_email VARCHAR(150) NULL,
  fare_paid      DECIMAL(10,2) NOT NULL,
  payment_method ENUM('cash','card','qr','online') NOT NULL DEFAULT 'cash',
  seller_id      INT UNSIGNED NULL,
  customer_id    INT UNSIGNED NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bookings_code (booking_code),
  UNIQUE KEY uq_bookings_schedule_seat (schedule_id, seat_number),
  KEY idx_bookings_seller_created (seller_id, created_at),
  KEY idx_bookings_created (created_at),
  KEY idx_bookings_customer_created (customer_id, created_at),
  CONSTRAINT fk_bookings_schedule FOREIGN KEY (schedule_id) REFERENCES schedules (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_bookings_seller   FOREIGN KEY (seller_id)   REFERENCES users (id)     ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_bookings_customer FOREIGN KEY (customer_id) REFERENCES users (id)     ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_bookings_seat CHECK (seat_number >= 1),
  CONSTRAINT chk_bookings_fare CHECK (fare_paid >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- tickets: issued once per booking
-- ---------------------------------------------------------------------
CREATE TABLE tickets (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_id    INT UNSIGNED NOT NULL,
  ticket_number VARCHAR(30) NOT NULL,
  issued_by     INT UNSIGNED NOT NULL,
  issued_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tickets_booking (booking_id),
  UNIQUE KEY uq_tickets_number (ticket_number),
  KEY idx_tickets_issued_by (issued_by),
  CONSTRAINT fk_tickets_booking FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_tickets_issuer  FOREIGN KEY (issued_by)  REFERENCES users (id)    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- SEED DATA
-- Test logins (bcrypt hashed below):
--   Admin          admin@example.com    / Admin@123
--   Ticket Seller  seller@example.com   / Seller@123
--   Ticket Seller  seller2@example.com  / Seller@123
--   Customer       customer@example.com / Customer@123
-- =====================================================================

INSERT INTO users (id, full_name, email, password_hash, role, phone, is_active) VALUES
  (1, 'System Admin',   'admin@example.com',    '$2b$10$MNeE3wN2uzNCKdc1TG2bp.IAxngX03jzxGRjhG/RyY5T8touFKJi2', 'admin',    NULL,         1),
  (2, 'Somchai Seller', 'seller@example.com',   '$2b$10$5ClHvS4hrOKLRkbkAYiRzupaddiITXDASC1lROxr00HZgBDkrL6W2', 'seller',   NULL,         1),
  (3, 'Malee Seller',   'seller2@example.com',  '$2b$10$5ClHvS4hrOKLRkbkAYiRzupaddiITXDASC1lROxr00HZgBDkrL6W2', 'seller',   NULL,         1),
  (4, 'Pim Customer',   'customer@example.com', '$2b$10$p/wJ0MJYAAMsL8AeWuBZbOJEkvkXom7zaOby.Pw3hxzw.pocU71LG', 'customer', '0865554444', 1);

INSERT INTO buses (id, plate_number, bus_name, bus_type, seat_count) VALUES
  (1, '10-1234 BKK', 'Express 01',       'Standard', 40),
  (2, '10-5678 BKK', 'Royal VIP 02',     'VIP',      24),
  (3, '15-2468 BKK', 'Night Sleeper 03', 'Sleeper',  30),
  (4, '10-9012 BKK', 'Express 04',       'Standard', 40);

INSERT INTO routes (id, origin, destination, distance_km, base_fare) VALUES
  (1, 'Bangkok',    'Chiang Mai', 700.0, 650.00),
  (2, 'Chiang Mai', 'Bangkok',    700.0, 650.00),
  (3, 'Bangkok',    'Pattaya',    147.0, 180.00),
  (4, 'Bangkok',    'Hua Hin',    200.0, 220.00),
  (5, 'Bangkok',    'Khon Kaen',  450.0, 420.00),
  (6, 'Bangkok',    'Phuket',     840.0, 900.00);

-- Departures are relative to the import day, so they are always upcoming.
INSERT INTO schedules (id, bus_id, route_id, departure_at, arrival_at, fare, status, created_by) VALUES
  ( 1, 2, 1, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '08:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '17:30:00'),  850.00, 'scheduled', 1),
  ( 2, 3, 1, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '21:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '06:30:00'),  750.00, 'scheduled', 1),
  ( 3, 2, 2, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '08:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '17:30:00'),  850.00, 'scheduled', 1),
  ( 4, 3, 2, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 3 DAY), '21:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 4 DAY), '06:30:00'),  750.00, 'scheduled', 1),
  ( 5, 1, 3, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '07:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '09:30:00'),  180.00, 'scheduled', 1),
  ( 6, 1, 3, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '15:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '17:30:00'),  180.00, 'scheduled', 1),
  ( 7, 4, 4, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '09:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 1 DAY), '12:30:00'),  220.00, 'scheduled', 1),
  ( 8, 4, 4, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '09:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '12:30:00'),  220.00, 'scheduled', 1),
  ( 9, 1, 5, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '10:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 2 DAY), '17:00:00'),  420.00, 'scheduled', 1),
  (10, 4, 5, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 4 DAY), '10:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 4 DAY), '17:00:00'),  420.00, 'scheduled', 1),
  (11, 3, 6, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 3 DAY), '18:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 4 DAY), '07:00:00'),  950.00, 'scheduled', 1),
  (12, 2, 6, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 5 DAY), '17:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 6 DAY), '06:00:00'), 1100.00, 'scheduled', 1),
  (13, 1, 3, TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 6 DAY), '07:00:00'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL 6 DAY), '09:30:00'),  180.00, 'cancelled', 1);

INSERT INTO bookings (id, schedule_id, seat_number, customer_name, customer_phone, customer_email, fare_paid, payment_method, seller_id, customer_id) VALUES
  (1, 1,  1, 'Anan Wongsa',      '0812345678', 'anan@example.com',     850.00, 'cash',   2,    NULL),
  (2, 1,  2, 'Ploy Chaiyaporn',  '0898765432', NULL,                   850.00, 'card',   2,    NULL),
  (3, 5, 10, 'Kittipong Srisuk', '0861112233', NULL,                   180.00, 'qr',     2,    NULL),
  (4, 7,  5, 'Nok Rattanakul',   '0823334455', 'nok@example.com',      220.00, 'cash',   3,    NULL),
  (5, 2, 12, 'David Miller',     '0954445566', NULL,                   750.00, 'card',   3,    NULL),
  (6, 3,  4, 'Pim Customer',     '0865554444', 'customer@example.com', 850.00, 'online', NULL, 4);

UPDATE bookings b
  JOIN schedules s ON s.id = b.schedule_id
   SET b.booking_code = CONCAT('BK-', DATE_FORMAT(s.departure_at, '%Y%m%d'), '-', LPAD(b.id, 5, '0'));

-- Tickets for bookings 1 to 4 and the online booking 6 (booking 5 is left unissued to demo "Issue ticket").
-- Online tickets are issued by the customer who booked them (spec 0005).
INSERT INTO tickets (booking_id, ticket_number, issued_by)
SELECT b.id, CONCAT('TKT-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-', LPAD(b.id, 5, '0')), COALESCE(b.seller_id, b.customer_id)
  FROM bookings b
 WHERE b.id IN (1, 2, 3, 4, 6);
