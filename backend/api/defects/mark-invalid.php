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

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    $pdo->beginTransaction();

    // Retrieve and lock the defect.
    $row = defect_lock(
        $pdo,
        $projectId,
        $defectId
    );

    // Only the assigned developer can mark it invalid.
    defect_require_assignee(
        $pdo,
        $row,
        $userId
    );

    // Validate lifecycle transition.
    defect_require_status(
        $pdo,
        $row,
        ["open", "in-progress"],
        "marked as invalid"
    );

    // Validate the required reason.
    $reason = $data["reason"] ?? null;

    if (
        !is_string($reason) ||
        trim($reason) === "" ||
        strlen($reason) > 65535
    ) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "reason" => "Provide a valid reason."
            ]
        );
    }

    $reason = trim($reason);

    $internalId = $row["id"];

    // Update defect status.
    defect_update_status(
        $pdo,
        $internalId,
        "invalid"
    );

    // Save the reason in developer notes.
    defect_add_note(
        $pdo,
        $internalId,
        $userId,
        "invalid",
        $reason
    );

    // Record history.
    defect_add_history(
        $pdo,
        $projectId,
        $internalId,
        $userId,
        "marked-invalid",
        "invalid",
        $reason
    );

    // Notify the reporter.
    defect_notify(
        $pdo,
        $projectId,
        $row["reporter_id"],
        $userId,
        $defectId,
        $defectId . " has been marked invalid",
        $row["title"]
    );

    // Record project activity.
    defect_log_activity(
        $pdo,
        $projectId,
        $userId,
        "marked-invalid",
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
        "Unable to mark the defect as invalid.",
        500
    );
}