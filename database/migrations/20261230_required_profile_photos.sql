CREATE TABLE IF NOT EXISTS user_profile_photos (
    user_id INT NOT NULL,
    photo_path VARCHAR(255) NOT NULL,
    PRIMARY KEY (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
