-- MariaDB 10.11 / MySQL 8.0 schema for Volmer's one-use purchase vouchers.
-- Import this file into the dedicated cPanel database using phpMyAdmin.

CREATE TABLE IF NOT EXISTS volmer_vouchers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  appointment_id CHAR(52) CHARACTER SET ascii COLLATE ascii_bin NULL,
  public_id CHAR(43) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  code VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_name VARCHAR(80) NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  amount_mdl SMALLINT UNSIGNED NOT NULL DEFAULT 1000,
  expires_on DATE NOT NULL DEFAULT '2027-01-30',
  status ENUM('pending', 'valid', 'redeemed', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  redeemed_at DATETIME NULL,
  redeemed_by VARCHAR(120) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_voucher_request (booking_request_id),
  UNIQUE KEY uq_voucher_appointment (appointment_id),
  UNIQUE KEY uq_voucher_public_id (public_id),
  UNIQUE KEY uq_voucher_code (code),
  KEY idx_voucher_status_expiry (status, expires_on),
  CONSTRAINT chk_voucher_amount CHECK (amount_mdl = 1000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS volmer_clients (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(254) NULL,
  preferred_locale ENUM('ro', 'ru') NOT NULL DEFAULT 'ro',
  notes TEXT NULL,
  source ENUM('website', 'manual') NOT NULL DEFAULT 'manual',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_volmer_client_identity (phone, first_name, last_name),
  KEY idx_volmer_client_name (last_name, first_name),
  KEY idx_volmer_client_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS volmer_appointments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  client_id BIGINT UNSIGNED NULL,
  google_event_id CHAR(52) CHARACTER SET ascii COLLATE ascii_bin NULL,
  booking_request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  appointment_for ENUM('self', 'parent') NOT NULL DEFAULT 'self',
  status ENUM('scheduled', 'completed', 'cancelled', 'no_show') NOT NULL DEFAULT 'scheduled',
  source ENUM('website', 'manual') NOT NULL DEFAULT 'website',
  internal_note VARCHAR(1000) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_volmer_appointment_google_event (google_event_id),
  UNIQUE KEY uq_volmer_appointment_booking_request (booking_request_id),
  KEY idx_volmer_appointment_date_status (appointment_date, status),
  KEY idx_volmer_appointment_client (client_id),
  CONSTRAINT fk_volmer_appointment_client FOREIGN KEY (client_id)
    REFERENCES volmer_clients (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS volmer_trials (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  client_id BIGINT UNSIGNED NULL,
  device_brand VARCHAR(100) NOT NULL,
  device_model VARCHAR(120) NOT NULL,
  serial_number VARCHAR(120) NULL,
  trial_start_date DATE NOT NULL,
  trial_end_date DATE NOT NULL,
  status ENUM('active', 'returned', 'purchased', 'cancelled') NOT NULL DEFAULT 'active',
  notes VARCHAR(2000) NULL,
  created_by VARCHAR(120) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_volmer_trial_status_end (status, trial_end_date),
  KEY idx_volmer_trial_client (client_id),
  CONSTRAINT fk_volmer_trial_client FOREIGN KEY (client_id)
    REFERENCES volmer_clients (id) ON DELETE SET NULL,
  CONSTRAINT chk_volmer_trial_dates CHECK (trial_end_date >= trial_start_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
