    CREATE TABLE IF NOT EXISTS fermentation_batches (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    batch_name VARCHAR(150) NOT NULL,
    slug VARCHAR(180) NOT NULL UNIQUE,
    type ENUM('Vegetable', 'Dairy', 'Beverage', 'Tea', 'Other') NOT NULL DEFAULT 'Vegetable',
    start_date DATE NULL,
    end_date DATE NULL,
    temperature_c DECIMAL(5, 2) NULL,
    status ENUM('Planned', 'Ongoing', 'Completed', 'Failed') NOT NULL DEFAULT 'Planned',
    ingredients VARCHAR(500) NULL,
    notes LONGTEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
