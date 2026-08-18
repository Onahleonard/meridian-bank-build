-- ============================================================================
-- LEOCOL ONLINE BANKING SYSTEM - CANONICAL DATABASE SCHEMA
-- Database: bank_db
-- Target: Single Database Source of Truth
-- Note: NO passbookXX tables, NO staking tables, ONE normalized relational schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `bank_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `bank_db`;

-- Drop legacy tables if they exist
DROP TABLE IF EXISTS `support_messages`;
DROP TABLE IF EXISTS `support_tickets`;
DROP TABLE IF EXISTS `audit_logs`;
DROP TABLE IF EXISTS `transaction_status_history`;
DROP TABLE IF EXISTS `account_status_history`;
DROP TABLE IF EXISTS `transaction_receipts`;
DROP TABLE IF EXISTS `otp_verifications`;
DROP TABLE IF EXISTS `device_verifications`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `beneficiaries`;
DROP TABLE IF EXISTS `transactions`;
DROP TABLE IF EXISTS `accounts`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `bank_contact_details`;

-- ----------------------------------------------------------------------------
-- Table: users
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `id` VARCHAR(36) NOT NULL,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `role` ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  `status` ENUM('active', 'deactivated', 'suspended') NOT NULL DEFAULT 'active',
  `avatar_url` VARCHAR(255) NULL,
  `two_factor_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: accounts
-- ----------------------------------------------------------------------------
CREATE TABLE `accounts` (
  `id` VARCHAR(36) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `account_number` VARCHAR(20) NOT NULL UNIQUE,
  `account_type` ENUM('CHECKING', 'SAVINGS') NOT NULL,
  `currency` VARCHAR(3) NOT NULL DEFAULT 'USD',
  `balance` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  `status` ENUM('ACTIVE', 'FROZEN', 'DORMANT', 'CLOSED') NOT NULL DEFAULT 'ACTIVE',
  `daily_transfer_limit` DECIMAL(14, 2) NOT NULL DEFAULT 25000.00,
  `frozen_reason` TEXT NULL,
  `frozen_by` VARCHAR(100) NULL,
  `frozen_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  INDEX `idx_accounts_user_id` (`user_id`),
  INDEX `idx_accounts_status` (`status`),
  INDEX `idx_accounts_acc_number` (`account_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: transactions
-- ----------------------------------------------------------------------------
CREATE TABLE `transactions` (
  `id` VARCHAR(36) NOT NULL,
  `reference` VARCHAR(40) NOT NULL UNIQUE,
  `sender_account_id` VARCHAR(36) NULL,
  `receiver_account_id` VARCHAR(36) NULL,
  `sender_account_number` VARCHAR(20) NULL,
  `receiver_account_number` VARCHAR(20) NULL,
  `sender_name` VARCHAR(100) NOT NULL,
  `receiver_name` VARCHAR(100) NOT NULL,
  `amount` DECIMAL(14, 2) NOT NULL,
  `currency` VARCHAR(3) NOT NULL DEFAULT 'USD',
  `transaction_type` ENUM('TRANSFER', 'DEPOSIT', 'WIRE', 'PAYMENT', 'WITHDRAWAL') NOT NULL DEFAULT 'TRANSFER',
  `status` ENUM('PENDING', 'COMPLETED', 'REJECTED', 'FROZEN') NOT NULL DEFAULT 'PENDING',
  `narration` VARCHAR(255) NOT NULL,
  `otp_verified` TINYINT(1) NOT NULL DEFAULT 1,
  `requires_admin_approval` TINYINT(1) NOT NULL DEFAULT 0,
  `reviewed_by` VARCHAR(100) NULL,
  `reviewed_at` TIMESTAMP NULL,
  `review_notes` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`sender_account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL,
  FOREIGN KEY (`receiver_account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL,
  INDEX `idx_transactions_ref` (`reference`),
  INDEX `idx_transactions_status` (`status`),
  INDEX `idx_transactions_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: transaction_receipts
-- ----------------------------------------------------------------------------
CREATE TABLE `transaction_receipts` (
  `id` VARCHAR(36) NOT NULL,
  `transaction_id` VARCHAR(36) NOT NULL,
  `reference` VARCHAR(40) NOT NULL,
  `receipt_number` VARCHAR(40) NOT NULL UNIQUE,
  `sender_name` VARCHAR(100) NOT NULL,
  `sender_account_number` VARCHAR(20) NOT NULL,
  `sender_bank_name` VARCHAR(100) NOT NULL,
  `receiver_name` VARCHAR(100) NOT NULL,
  `receiver_account_number` VARCHAR(20) NOT NULL,
  `receiver_bank_name` VARCHAR(100) NOT NULL,
  `amount` DECIMAL(14, 2) NOT NULL,
  `currency` VARCHAR(3) NOT NULL DEFAULT 'USD',
  `fee` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  `total_debited` DECIMAL(14, 2) NOT NULL,
  `status` ENUM('PENDING', 'COMPLETED', 'REJECTED', 'FROZEN') NOT NULL,
  `narration` VARCHAR(255) NOT NULL,
  `generated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`id`) ON DELETE CASCADE,
  INDEX `idx_receipts_tx` (`transaction_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: beneficiaries
-- ----------------------------------------------------------------------------
CREATE TABLE `beneficiaries` (
  `id` VARCHAR(36) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `account_number` VARCHAR(20) NOT NULL,
  `bank_name` VARCHAR(100) NOT NULL,
  `routing_number` VARCHAR(20) NULL,
  `email` VARCHAR(100) NULL,
  `nickname` VARCHAR(50) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: account_status_history
-- ----------------------------------------------------------------------------
CREATE TABLE `account_status_history` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `account_number` VARCHAR(20) NOT NULL,
  `previous_status` ENUM('ACTIVE', 'FROZEN', 'DORMANT', 'CLOSED') NOT NULL,
  `new_status` ENUM('ACTIVE', 'FROZEN', 'DORMANT', 'CLOSED') NOT NULL,
  `reason` TEXT NOT NULL,
  `performed_by_user_id` VARCHAR(36) NOT NULL,
  `performed_by_name` VARCHAR(100) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: transaction_status_history
-- ----------------------------------------------------------------------------
CREATE TABLE `transaction_status_history` (
  `id` VARCHAR(36) NOT NULL,
  `transaction_id` VARCHAR(36) NOT NULL,
  `transaction_reference` VARCHAR(40) NOT NULL,
  `previous_status` ENUM('PENDING', 'COMPLETED', 'REJECTED', 'FROZEN') NOT NULL,
  `new_status` ENUM('PENDING', 'COMPLETED', 'REJECTED', 'FROZEN') NOT NULL,
  `reason` TEXT NOT NULL,
  `performed_by_user_id` VARCHAR(36) NOT NULL,
  `performed_by_name` VARCHAR(100) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: support_tickets
-- ----------------------------------------------------------------------------
CREATE TABLE `support_tickets` (
  `id` VARCHAR(36) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `ticket_number` VARCHAR(30) NOT NULL UNIQUE,
  `category` ENUM('TRANSACTION', 'ACCOUNT_SECURITY', 'TRANSFER_ISSUE', 'CARD_SERVICES', 'GENERAL') NOT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `status` ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'OPEN',
  `priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM',
  `transaction_reference` VARCHAR(40) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: support_messages
-- ----------------------------------------------------------------------------
CREATE TABLE `support_messages` (
  `id` VARCHAR(36) NOT NULL,
  `ticket_id` VARCHAR(36) NOT NULL,
  `sender_user_id` VARCHAR(36) NOT NULL,
  `sender_name` VARCHAR(100) NOT NULL,
  `sender_role` ENUM('customer', 'admin') NOT NULL,
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: notifications
-- ----------------------------------------------------------------------------
CREATE TABLE `notifications` (
  `id` VARCHAR(36) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('TRANSACTION', 'SECURITY', 'ADMIN', 'SUPPORT', 'ACCOUNT') NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `link` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: otp_verifications
-- ----------------------------------------------------------------------------
CREATE TABLE `otp_verifications` (
  `id` VARCHAR(36) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `code` VARCHAR(6) NOT NULL,
  `action` VARCHAR(50) NOT NULL,
  `reference_id` VARCHAR(100) NULL,
  `expires_at` TIMESTAMP NOT NULL,
  `is_used` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: device_verifications
-- ----------------------------------------------------------------------------
CREATE TABLE `device_verifications` (
  `id` VARCHAR(36) NOT NULL,
  `user_id` VARCHAR(36) NOT NULL,
  `device_name` VARCHAR(100) NOT NULL,
  `ip_address` VARCHAR(45) NOT NULL,
  `browser` VARCHAR(100) NOT NULL,
  `location` VARCHAR(100) NOT NULL,
  `is_trusted` TINYINT(1) NOT NULL DEFAULT 1,
  `last_active_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: audit_logs
-- ----------------------------------------------------------------------------
CREATE TABLE `audit_logs` (
  `id` VARCHAR(36) NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `actor_user_id` VARCHAR(36) NOT NULL,
  `actor_name` VARCHAR(100) NOT NULL,
  `actor_role` ENUM('customer', 'admin') NOT NULL,
  `target_type` ENUM('USER', 'ACCOUNT', 'TRANSACTION', 'TICKET', 'SECURITY', 'SYSTEM') NOT NULL,
  `target_id` VARCHAR(36) NULL,
  `target_reference` VARCHAR(50) NULL,
  `details` TEXT NOT NULL,
  `ip_address` VARCHAR(45) NOT NULL DEFAULT '127.0.0.1',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_audit_actor` (`actor_user_id`),
  INDEX `idx_audit_target` (`target_type`, `target_id`),
  INDEX `idx_audit_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: bank_contact_details
-- ----------------------------------------------------------------------------
CREATE TABLE `bank_contact_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `institution_name` VARCHAR(100) NOT NULL DEFAULT 'LEOCOL Digital Bank N.A.',
  `swift_bic` VARCHAR(20) NOT NULL DEFAULT 'LEOCUSB33XXX',
  `routing_number` VARCHAR(20) NOT NULL DEFAULT '122000496',
  `support_email` VARCHAR(100) NOT NULL DEFAULT 'support@leocolbank.com',
  `support_phone` VARCHAR(30) NOT NULL DEFAULT '+1 (800) 555-LEOCOL',
  `headquarters_address` VARCHAR(255) NOT NULL DEFAULT '100 Wall Street, Floor 28, Financial District, New York, NY 10005',
  `working_hours` VARCHAR(100) NOT NULL DEFAULT '24/7 Security Operations & Priority Wire Desk',
  `approval_threshold` DECIMAL(14, 2) NOT NULL DEFAULT 5000.00,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Initial Seeds for Testing & Demonstration
-- ----------------------------------------------------------------------------
INSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `full_name`, `phone`, `role`, `status`, `two_factor_enabled`) VALUES
('usr-admin-01', 'admin_sarah', 'admin@leocolbank.com', '$2y$10$e8wZ3B3g6yM0G7X9.1jN..uQ7y8Z4ZfQ1g3h5j7k9m1n3p5q7r9t', 'Sarah Jenkins (Chief Risk & Compliance)', '+1 (555) 019-2834', 'admin', 'active', 1),
('usr-cust-01', 'trevor_kele', 'officialtrevorkele@gmail.com', '$2y$10$e8wZ3B3g6yM0G7X9.1jN..uQ7y8Z4ZfQ1g3h5j7k9m1n3p5q7r9t', 'Trevor Kele', '+1 (555) 234-5678', 'customer', 'active', 1),
('usr-cust-02', 'eleanor_vance', 'eleanor.vance@acmecorp.com', '$2y$10$e8wZ3B3g6yM0G7X9.1jN..uQ7y8Z4ZfQ1g3h5j7k9m1n3p5q7r9t', 'Eleanor Vance', '+1 (555) 876-5432', 'customer', 'active', 1),
('usr-cust-03', 'marcus_reed', 'm.reed@vanguardtech.io', '$2y$10$e8wZ3B3g6yM0G7X9.1jN..uQ7y8Z4ZfQ1g3h5j7k9m1n3p5q7r9t', 'Marcus Reed', '+1 (555) 345-6789', 'customer', 'active', 1);

INSERT INTO `accounts` (`id`, `user_id`, `account_number`, `account_type`, `currency`, `balance`, `status`, `daily_transfer_limit`) VALUES
('acc-trevor-chk', 'usr-cust-01', '1004829101', 'CHECKING', 'USD', 48250.00, 'ACTIVE', 50000.00),
('acc-trevor-sav', 'usr-cust-01', '2004829102', 'SAVINGS', 'USD', 125000.00, 'ACTIVE', 25000.00),
('acc-eleanor-chk', 'usr-cust-02', '1008492019', 'CHECKING', 'USD', 19450.50, 'ACTIVE', 30000.00),
('acc-eleanor-sav', 'usr-cust-02', '2008492020', 'SAVINGS', 'USD', 78300.00, 'ACTIVE', 15000.00),
('acc-marcus-chk', 'usr-cust-03', '1009948201', 'CHECKING', 'USD', 5100.00, 'FROZEN', 10000.00);

UPDATE `accounts` SET `frozen_reason` = 'Flagged for multiple rapid wire attempts from unrecognized IP', `frozen_by` = 'Sarah Jenkins', `frozen_at` = NOW() WHERE `id` = 'acc-marcus-chk';

INSERT INTO `bank_contact_details` (`institution_name`, `swift_bic`, `routing_number`, `support_email`, `support_phone`, `headquarters_address`, `working_hours`, `approval_threshold`) VALUES
('LEOCOL Digital Bank N.A.', 'LEOCUSB33XXX', '122000496', 'support@leocolbank.com', '+1 (800) 555-LEOCOL', '100 Wall Street, Floor 28, Financial District, New York, NY 10005', '24/7 Security Operations & Priority Wire Desk', 5000.00);
