<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $defectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "fix");

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Retrieve and lock the defect.
    $row = defect_lock(
        $pdo,
        $projectId,
        $defectId
    );

    // Only the assigned developer can start fixing.
    defect_require_assignee(
        $pdo,
        $row,
        $userId
    );

    // Validate lifecycle transition.
    defect_require_status(
        $pdo,
        $row,
        ["open", "reopened"],
        "started"
    );

    $internalId = $row["id"];

    // Update defect status.
    defect_update_status(
        $pdo,
        $internalId,
        "in-progress"
    );

    // Record history.
    defect_add_history(
        $pdo,
        $projectId,
        $internalId,
        $userId,
        "started-fixing",
        "in-progress"
    );

    // Notify the person the defect is waiting on.
    defect_notify(
        $pdo,
        $projectId,
        $row["assignee_id"],
        $userId,
        $defectId,
        $defectId . " is now in progress",
        $row["title"]
    );

    // Record project activity.
    defect_log_activity(
        $pdo,
        $projectId,
        $userId,
        "started-fixing",
        $defectId,
        $row["title"]
    );

    // Return the updated defect.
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
        "Unable to start fixing the defect.",
        500
    );
}