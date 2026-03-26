-- Run this in MySQL to set up the database

CREATE DATABASE IF NOT EXISTS children_mgmt;
USE children_mgmt;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS children (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  age INT NOT NULL,
  sex ENUM('Male', 'Female') NOT NULL,
  date_registered DATE NOT NULL,
  from_where VARCHAR(255),
  reason_for_admission TEXT,
  description TEXT,
  status ENUM('Active', 'Departed') DEFAULT 'Active',
  departure_date DATE,
  departure_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
