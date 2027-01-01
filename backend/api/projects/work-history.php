<?php

function project_work_history_ensure($pdo)
{
    static $ready = false;
    if ($ready) {
        return;
    }

    $pdo->exec("CREATE TABLE IF NOT EXISTS work_assignment_history (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        project_id INT NOT NULL,
        item_type VARCHAR(30) NOT NULL,
        item_id VARCHAR(80) NOT NULL,
        assignee_id INT NOT NULL,
        due_date DATE DEFAULT NULL,
        assigned_at DATETIME NOT NULL,
        completed_at DATETIME DEFAULT NULL,
        state ENUM('active','completed','reassigned','cancelled') NOT NULL DEFAULT 'active',
        PRIMARY KEY (id),
        KEY idx_work_history_person (assignee_id, state, completed_at),
        KEY idx_work_history_item (project_id, item_type, item_id, state)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci");

    $ready = true;
}

function project_work_history_assign($pdo, $projectId, $itemType, $itemId, $assigneeId, $dueDate)
{
    $stmt = $pdo->prepare("SELECT id, assignee_id, due_date
        FROM work_assignment_history
        WHERE project_id = ? AND item_type = ? AND item_id = ? AND state = 'active'
        ORDER BY id DESC LIMIT 1 FOR UPDATE");
    $stmt->execute([$projectId, $itemType, (string)$itemId]);
    $active = $stmt->fetch();

    if (
        $active && $assigneeId !== null &&
        (string)$active["assignee_id"] === (string)$assigneeId &&
        $active["due_date"] === $dueDate
    ) {
        return;
    }

    if ($active) {
        $stmt = $pdo->prepare("UPDATE work_assignment_history
            SET state = ?, completed_at = NULL
            WHERE id = ?");
        $stmt->execute([$assigneeId === null ? "cancelled" : "reassigned", $active["id"]]);
    }

    if ($assigneeId !== null) {
        $stmt = $pdo->prepare("INSERT INTO work_assignment_history
            (project_id, item_type, item_id, assignee_id, due_date, assigned_at)
            VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())");
        $stmt->execute([$projectId, $itemType, (string)$itemId, $assigneeId, $dueDate]);
    }
}

function project_work_history_complete($pdo, $projectId, $itemType, $itemId)
{
    $stmt = $pdo->prepare("UPDATE work_assignment_history
        SET state = 'completed', completed_at = UTC_TIMESTAMP()
        WHERE project_id = ? AND item_type = ? AND item_id = ? AND state = 'active'");
    $stmt->execute([$projectId, $itemType, (string)$itemId]);
}

function project_work_history_reopen($pdo, $projectId, $itemType, $itemId)
{
    $stmt = $pdo->prepare("UPDATE work_assignment_history
        SET state = 'active', completed_at = NULL
        WHERE project_id = ? AND item_type = ? AND item_id = ? AND state = 'completed'
        ORDER BY id DESC LIMIT 1");
    $stmt->execute([$projectId, $itemType, (string)$itemId]);
}

function project_work_history_summary($pdo, $projectId, $userId)
{
    project_work_history_ensure($pdo);
    $stmt = $pdo->prepare("SELECT due_date, completed_at
        FROM work_assignment_history
        WHERE project_id = ? AND assignee_id = ? AND state = 'completed'
          AND due_date IS NOT NULL
          AND completed_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY");
    $stmt->execute([$projectId, $userId]);

    $eligible = 0;
    $onTime = 0;
    foreach ($stmt->fetchAll() as $row) {
        if (empty($row["due_date"]) || empty($row["completed_at"])) {
            continue;
        }
        $date = new DateTime($row["completed_at"], new DateTimeZone("UTC"));
        $date->setTimezone(new DateTimeZone("Asia/Amman"));
        $eligible++;
        if ($date->format("Y-m-d") <= $row["due_date"]) {
            $onTime++;
        }
    }

    return [
        "eligible" => $eligible,
        "onTime" => $onTime,
        "rate" => $eligible > 0 ? round(($onTime / $eligible) * 100) : null
    ];
}

function project_work_history_person_summary($pdo, $userId)
{
    project_work_history_ensure($pdo);
    $stmt = $pdo->prepare("SELECT due_date, completed_at
        FROM work_assignment_history
        WHERE assignee_id = ? AND state = 'completed'
          AND due_date IS NOT NULL
          AND completed_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY");
    $stmt->execute([$userId]);

    $eligible = 0;
    $onTime = 0;
    foreach ($stmt->fetchAll() as $row) {
        if (empty($row["due_date"]) || empty($row["completed_at"])) {
            continue;
        }
        $date = new DateTime($row["completed_at"], new DateTimeZone("UTC"));
        $date->setTimezone(new DateTimeZone("Asia/Amman"));
        $eligible++;
        if ($date->format("Y-m-d") <= $row["due_date"]) {
            $onTime++;
        }
    }

    return [
        "eligible" => $eligible,
        "onTime" => $onTime,
        "rate" => $eligible > 0 ? round(($onTime / $eligible) * 100) : null
    ];
}
