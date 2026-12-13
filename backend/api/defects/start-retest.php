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

    require_capability($member, "test");

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Retrieve and lock the defect.
    $row = defect_lock(
        $pdo,
        $projectId,
        $defectId
    );

    // Only fixed defects can enter retest.
    defect_require_status(
        $pdo,
        $row,
        ["fixed"],
        "retested"
    );

    $internalId = $row["id"];

    // Update defect status.
    defect_update_status(
        $pdo,
        $internalId,
        "retest"
    );

    // Record who started the retest.
    defect_add_history(
        $pdo,
        $projectId,
        $internalId,
        $userId,
        "started-retest",
        "retest"
    );

    // Notify the person responsible for the retest.
    defect_notify(
        $pdo,
        $projectId,
        $userId,
        $userId,
        $defectId,
        $defectId . " is now in retest",
        $row["title"]
    );

    // Record project activity.
    defect_log_activity(
        $pdo,
        $projectId,
        $userId,
        "started-retest",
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
        "Unable to start the defect retest.",
        500
    );
}