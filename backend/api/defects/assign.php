<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";
require_once __DIR__ . "/../projects/work-history.php";

/** @var string $projectId */
/** @var string $defectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "manage");
    project_work_history_ensure($pdo);

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($data)) {
        api_error("validation", "Invalid request body.", 422);
    }

    $assigneeId = $data["assigneeId"] ?? null;

    $pdo->beginTransaction();

    // Lock defect.
    $stmt = $pdo->prepare("
        SELECT id, title, status, assignee_id, due_date
        FROM defects
        WHERE project_id = ?
        AND public_id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId, $defectId]);

    $row = $stmt->fetch();

    if (!$row) {
        $pdo->rollBack();
        api_error("not_found", "Defect not found.", 404);
    }

    // Only defects awaiting a fix can be reassigned.
    if (!in_array(
        $row["status"],
        ["open", "in-progress", "reopened"],
        true
    )) {
        $pdo->rollBack();

        api_error(
            "conflict",
            "This defect cannot be reassigned in its current status.",
            409
        );
    }

    // Validate new assignee.
    if (!defect_valid_assignee($pdo, $projectId, $assigneeId)) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "assigneeId" => "This person cannot fix defects."
            ]
        );
    }

    $internalId = $row["id"];

    // Avoid duplicate notifications for unchanged assignments.
    if ((int)$row["assignee_id"] !== (int)$assigneeId) {
        $stmt = $pdo->prepare("
            UPDATE defects
            SET assignee_id = ?,
                updated_at = NOW()
            WHERE id = ?
            AND project_id = ?
        ");

        $stmt->execute([
            $assigneeId,
            $internalId,
            $projectId
        ]);

        // Retrieve new assignee name.
        $stmt = $pdo->prepare("
            SELECT first_name, last_name
            FROM users
            WHERE id = ?
        ");

        $stmt->execute([$assigneeId]);

        $assignee = $stmt->fetch();

        $assigneeName = trim(
            $assignee["first_name"] . " " .
            $assignee["last_name"]
        );

        // Record history without changing defect status.
        defect_add_history(
            $pdo,
            $projectId,
            $internalId,
            $userId,
            "assigned",
            $row["status"],
            "Assigned to " . $assigneeName . "."
        );

        // Notify new assignee.
        defect_notify(
            $pdo,
            $projectId,
            $assigneeId,
            $userId,
            $defectId,
            "A defect has been assigned to you",
            $defectId . ": " . $row["title"]
        );

        defect_log_activity(
            $pdo,
            $projectId,
            $userId,
            "assigned",
            $defectId,
            $row["title"]
        );
    }

    project_work_history_assign(
        $pdo,
        $projectId,
        "defect",
        $defectId,
        $assigneeId,
        $row["due_date"]
    );

    $defect = defect_full(
        $pdo,
        $projectId,
        $defectId,
        $member["capabilities"],
        $userId
    );

    $pdo->commit();

    json_response($defect);

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to assign the defect.",
        500
    );
}
