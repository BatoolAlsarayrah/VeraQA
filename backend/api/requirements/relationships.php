<?php

function requirement_relationships_ensure_table(PDO $pdo)
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS requirement_relationships (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        requirement_id INT NOT NULL,
        related_requirement_id INT NOT NULL,
        relationship_type ENUM('duplicate', 'contradiction') NOT NULL,
        description TEXT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_requirement_relation (requirement_id, related_requirement_id, relationship_type),
        KEY idx_requirement_relation_project (project_id, requirement_id),
        KEY idx_requirement_relation_related (project_id, related_requirement_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
