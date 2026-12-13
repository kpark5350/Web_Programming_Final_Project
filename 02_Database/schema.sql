CREATE TABLE IF NOT EXISTS sw_users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sw_games (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    variant VARCHAR(20) NOT NULL,
    board_size TINYINT UNSIGNED NOT NULL,
    difficulty VARCHAR(10) NOT NULL,
    initial_board TEXT NOT NULL,
    moves INT UNSIGNED NOT NULL DEFAULT 0,
    seconds INT UNSIGNED NOT NULL DEFAULT 0,
    hints_used TINYINT UNSIGNED NOT NULL DEFAULT 0,
    previews_used TINYINT UNSIGNED NOT NULL DEFAULT 0,
    status ENUM('active', 'completed', 'abandoned') NOT NULL DEFAULT 'active',
    started_at DATETIME NOT NULL,
    completed_at DATETIME DEFAULT NULL,
    FOREIGN KEY (user_id) REFERENCES sw_users(id) ON DELETE CASCADE,
    INDEX idx_history (user_id, status, completed_at),
    INDEX idx_leaderboard (status, board_size, difficulty, seconds, moves)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;