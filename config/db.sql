-- ============================================================
-- Hostel Management System - Database Schema & Seed Data
-- Run: mysql -u root -p < config/db.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS hostel_db;
USE hostel_db;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','student','manager') NOT NULL DEFAULT 'student',
  phone VARCHAR(20),
  address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_number VARCHAR(20) UNIQUE NOT NULL,
  type ENUM('single','double','triple') NOT NULL DEFAULT 'single',
  capacity INT NOT NULL DEFAULT 1,
  occupied INT NOT NULL DEFAULT 0,
  floor INT NOT NULL DEFAULT 1,
  price_per_month DECIMAL(10,2) NOT NULL DEFAULT 5000.00,
  amenities TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Room allocations table
CREATE TABLE IF NOT EXISTS room_allocations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  room_id INT NOT NULL,
  assigned_date DATE NOT NULL,
  vacated_date DATE,
  is_active TINYINT(1) DEFAULT 1,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

-- Fee payments table
CREATE TABLE IF NOT EXISTS fee_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('paid','pending') NOT NULL DEFAULT 'pending',
  due_date DATE NOT NULL,
  paid_date DATE,
  month VARCHAR(20) NOT NULL,
  year INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) DEFAULT 0,
  type ENUM('fee','room','general') DEFAULT 'general',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Admin: password = admin123
INSERT IGNORE INTO users (name, email, password_hash, role, phone) VALUES
('Admin User', 'admin@hostel.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh', 'admin', '9000000001');

-- Managers: password = manager123
INSERT IGNORE INTO users (name, email, password_hash, role, phone) VALUES
('Mr. Rajan Kumar', 'manager1@hostel.com', '$2a$10$8K1p/a0dR1xqM5NKdB.A5OkIxk2tP8H5q7VNJZcqKHXnM/.I2GRO2', 'manager', '9000000002'),
('Ms. Priya Sharma', 'manager2@hostel.com', '$2a$10$8K1p/a0dR1xqM5NKdB.A5OkIxk2tP8H5q7VNJZcqKHXnM/.I2GRO2', 'manager', '9000000003');

-- Students: password = student123
INSERT IGNORE INTO users (name, email, password_hash, role, phone, address) VALUES
('Aarav Singh', 'student1@hostel.com', '$2a$10$YJ.5E3sMvF4a0Vba.T3EEeEWPc3H7jB.m8IpAzLbPpBMRiAV3S1O', 'student', '9111111111', 'Delhi'),
('Priya Patel', 'student2@hostel.com', '$2a$10$YJ.5E3sMvF4a0Vba.T3EEeEWPc3H7jB.m8IpAzLbPpBMRiAV3S1O', 'student', '9222222222', 'Mumbai'),
('Rahul Verma', 'student3@hostel.com', '$2a$10$YJ.5E3sMvF4a0Vba.T3EEeEWPc3H7jB.m8IpAzLbPpBMRiAV3S1O', 'student', '9333333333', 'Chennai'),
('Ananya Gupta', 'student4@hostel.com', '$2a$10$YJ.5E3sMvF4a0Vba.T3EEeEWPc3H7jB.m8IpAzLbPpBMRiAV3S1O', 'student', '9444444444', 'Kolkata'),
('Vikram Nair', 'student5@hostel.com', '$2a$10$YJ.5E3sMvF4a0Vba.T3EEeEWPc3H7jB.m8IpAzLbPpBMRiAV3S1O', 'student', '9555555555', 'Bangalore');

-- Rooms
INSERT IGNORE INTO rooms (room_number, type, capacity, occupied, floor, price_per_month, amenities) VALUES
('101', 'single', 1, 1, 1, 4000.00, 'AC, WiFi, Attached Bathroom'),
('102', 'double', 2, 2, 1, 3000.00, 'WiFi, Attached Bathroom'),
('103', 'triple', 3, 1, 1, 2500.00, 'WiFi, Common Bathroom'),
('201', 'single', 1, 0, 2, 4500.00, 'AC, WiFi, Attached Bathroom, Balcony'),
('202', 'double', 2, 1, 2, 3500.00, 'AC, WiFi, Attached Bathroom'),
('203', 'triple', 3, 0, 2, 2800.00, 'WiFi, Common Bathroom'),
('301', 'single', 1, 1, 3, 5000.00, 'AC, WiFi, Attached Bathroom, Study Table'),
('302', 'double', 2, 0, 3, 4000.00, 'AC, WiFi, Attached Bathroom'),
('303', 'triple', 3, 3, 3, 3000.00, 'WiFi, Common Bathroom'),
('401', 'single', 1, 0, 4, 5500.00, 'AC, WiFi, Attached Bathroom, City View');

-- Room allocations (students 4-8 are student IDs)
INSERT IGNORE INTO room_allocations (student_id, room_id, assigned_date, is_active) VALUES
(4, 1, '2026-01-15', 1),
(5, 2, '2026-01-20', 1),
(6, 2, '2026-01-20', 1),
(7, 3, '2026-02-01', 1),
(8, 5, '2026-02-10', 1);

-- Fee payments
INSERT IGNORE INTO fee_payments (student_id, amount, status, due_date, paid_date, month, year) VALUES
(4, 4000.00, 'paid', '2026-03-01', '2026-02-28', 'March', 2026),
(5, 3000.00, 'pending', '2026-03-01', NULL, 'March', 2026),
(6, 3000.00, 'paid', '2026-03-01', '2026-02-27', 'March', 2026),
(7, 2500.00, 'pending', '2026-03-01', NULL, 'March', 2026),
(8, 3500.00, 'paid', '2026-03-01', '2026-03-01', 'March', 2026),
(4, 4000.00, 'paid', '2026-02-01', '2026-01-30', 'February', 2026),
(5, 3000.00, 'paid', '2026-02-01', '2026-02-02', 'February', 2026),
(6, 3000.00, 'pending', '2026-02-01', NULL, 'February', 2026),
(7, 2500.00, 'paid', '2026-02-01', '2026-02-03', 'February', 2026),
(8, 3500.00, 'paid', '2026-02-01', '2026-01-31', 'February', 2026);

-- Notifications
INSERT IGNORE INTO notifications (user_id, message, is_read, type) VALUES
(1, 'Student Priya Patel has a pending fee of ₹3000 for March 2026.', 0, 'fee'),
(1, 'Student Rahul Verma has a pending fee of ₹2500 for March 2026.', 0, 'fee'),
(1, 'Student Ananya Gupta has a pending fee of ₹3000 for February 2026.', 1, 'fee'),
(5, 'Your room (102) has been assigned. Welcome to the hostel!', 1, 'room'),
(5, 'Your fee of ₹3000 for March 2026 is pending. Please pay by March 1.', 0, 'fee'),
(6, 'Your room (102) has been assigned. Welcome to the hostel!', 1, 'room'),
(7, 'Your room (103) has been assigned. Welcome to the hostel!', 1, 'room'),
(7, 'Your fee of ₹2500 for March 2026 is pending. Please pay by March 1.', 0, 'fee'),
(4, 'Your fee of ₹4000 for March 2026 has been received. Thank you!', 0, 'fee'),
(8, 'Your room (202) has been assigned. Welcome to the hostel!', 1, 'room');
