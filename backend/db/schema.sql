CREATE DATABASE IF NOT EXISTS chatgpt_clone;
USE chatgpt_clone;

-- One row per chat (what you see in the sidebar)
CREATE TABLE IF NOT EXISTS conversations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,          -- sidebar label
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP  -- used to sort newest first
);

-- One row per question or answer
CREATE TABLE IF NOT EXISTS messages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    conversation_id BIGINT UNSIGNED NOT NULL,   -- which chat it belongs to
    role ENUM('user', 'assistant') NOT NULL,
    content TEXT NOT NULL,
    token_count INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- deleting a chat also deletes its messages
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);