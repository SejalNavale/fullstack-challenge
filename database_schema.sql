-- Store Rating System Database Schema
-- MySQL Database Setup

-- Create database
CREATE DATABASE IF NOT EXISTS store_rating_system;
USE store_rating_system;

-- Users table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    address VARCHAR(400) DEFAULT '',
    role ENUM('admin', 'user', 'owner') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT chk_name_length CHECK (CHAR_LENGTH(name) >= 20 AND CHAR_LENGTH(name) <= 60),
    CONSTRAINT chk_address_length CHECK (CHAR_LENGTH(address) <= 400),
    CONSTRAINT chk_email_format CHECK (email REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Stores table
CREATE TABLE stores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    address VARCHAR(400) DEFAULT '',
    ownerId INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign key constraint
    FOREIGN KEY (ownerId) REFERENCES users(id) ON DELETE SET NULL,
    
    -- Constraints
    CONSTRAINT chk_store_name_length CHECK (CHAR_LENGTH(name) <= 100),
    CONSTRAINT chk_store_address_length CHECK (CHAR_LENGTH(address) <= 400),
    CONSTRAINT chk_store_email_format CHECK (email REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Ratings table
CREATE TABLE ratings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId INT NOT NULL,
    storeId INT NOT NULL,
    rating INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign key constraints
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (storeId) REFERENCES stores(id) ON DELETE CASCADE,
    
    -- Constraints
    CONSTRAINT chk_rating_range CHECK (rating >= 1 AND rating <= 5),
    
    -- Unique constraint: one rating per user per store
    UNIQUE KEY unique_user_store_rating (userId, storeId)
);

-- Indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_stores_owner ON stores(ownerId);
CREATE INDEX idx_ratings_user ON ratings(userId);
CREATE INDEX idx_ratings_store ON ratings(storeId);
CREATE INDEX idx_ratings_rating ON ratings(rating);

-- Insert sample data (optional)
-- Note: Passwords are hashed using bcrypt with salt rounds 10
-- Sample password for all users: "TestPass123!"

-- Sample Admin User
INSERT INTO users (name, email, password, address, role) VALUES 
('Administrator Default Long Name 12345', 'admin@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin Address, City, State', 'admin');

-- Sample Owner User
INSERT INTO users (name, email, password, address, role) VALUES 
('Store Owner Long Name Example 12345', 'owner@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Owner Address, City, State', 'owner');

-- Sample Regular User
INSERT INTO users (name, email, password, address, role) VALUES 
('Regular User Long Name Example 12345', 'user@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'User Address, City, State', 'user');

-- Sample Stores
INSERT INTO stores (name, email, address, ownerId) VALUES 
('Best Electronics Store', 'electronics@store.com', '123 Tech Street, Silicon Valley, CA', 2),
('Fashion Boutique', 'fashion@store.com', '456 Style Avenue, New York, NY', 2),
('Coffee Corner', 'coffee@store.com', '789 Brew Lane, Seattle, WA', NULL),
('Book Paradise', 'books@store.com', '321 Read Road, Boston, MA', NULL);

-- Sample Ratings
INSERT INTO ratings (userId, storeId, rating) VALUES 
(3, 1, 5),
(3, 2, 4),
(3, 3, 3),
(3, 4, 5);

-- Create a view for store statistics
CREATE VIEW store_stats AS
SELECT 
    s.id,
    s.name,
    s.email,
    s.address,
    s.ownerId,
    u.name AS ownerName,
    COALESCE(AVG(r.rating), 0) AS avgRating,
    COUNT(r.id) AS ratingsCount
FROM stores s
LEFT JOIN ratings r ON s.id = r.storeId
LEFT JOIN users u ON s.ownerId = u.id
GROUP BY s.id, s.name, s.email, s.address, s.ownerId, u.name;

-- Create a view for user statistics (for owners)
CREATE VIEW owner_stats AS
SELECT 
    u.id AS ownerId,
    u.name AS ownerName,
    COUNT(DISTINCT s.id) AS totalStores,
    COALESCE(AVG(r.rating), 0) AS avgRatingAcrossStores,
    COUNT(r.id) AS totalRatings
FROM users u
LEFT JOIN stores s ON u.id = s.ownerId
LEFT JOIN ratings r ON s.id = r.storeId
WHERE u.role = 'owner'
GROUP BY u.id, u.name;
