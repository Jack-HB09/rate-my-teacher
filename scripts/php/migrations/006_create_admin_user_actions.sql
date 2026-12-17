CREATE TABLE IF NOT EXISTS admin_user_actions (
    action_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    target_user_id BIGINT UNSIGNED NOT NULL,
    admin_user_id BIGINT UNSIGNED NOT NULL,
    action_type VARCHAR(32) NOT NULL,
    previous_role INT UNSIGNED NOT NULL,
    new_role INT UNSIGNED NOT NULL,
    previous_status INT UNSIGNED NOT NULL,
    new_status INT UNSIGNED NOT NULL,
    reason VARCHAR(500) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (action_id),
    KEY idx_admin_user_actions_target (target_user_id),
    KEY idx_admin_user_actions_admin (admin_user_id),
    KEY idx_admin_user_actions_created (created_at),
    CONSTRAINT fk_admin_user_actions_target
        FOREIGN KEY (target_user_id) REFERENCES users (id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_admin_user_actions_admin
        FOREIGN KEY (admin_user_id) REFERENCES users (id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
