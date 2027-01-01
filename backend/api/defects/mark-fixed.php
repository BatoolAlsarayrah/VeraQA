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

    require_capability($member, "fix");
    project_work_history_ensure($pdo);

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

    // Only the assigned developer can mark it fixed.
    defect_require_assignee(
        $pdo,
        $row,
        $userId
    );

    // The defect must currently be in progress.
    defect_require_status(
        $pdo,
        $row,
        ["in-progress"],
        "marked as fixed"
    );

    // Validate the required fix note.
    $note = $data["note"] ?? null;

    if (
        !is_string($note) ||
        trim($note) === "" ||
        strlen($note) > 65535
    ) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "note" => "Provide a valid fix note."
            ]
        );
    }

    $note = trim($note);

    $internalId = $row["id"];

    // Update defect status.
    defect_update_status(
        $pdo,
        $internalId,
        "fixed"
    );

    // Save developer note.
    defect_add_note(
        $pdo,
        $internalId,
        $userId,
        "fix",
        $note
    );

    // Record history.
    defect_add_history(
        $pdo,
        $projectId,
        $internalId,
        $userId,
        "marked-fixed",
        "fixed",
        $note
    );

    // Notify the reporter that the defect is ready for retest.
    defect_notify(
        $pdo,
        $projectId,
        $row["reporter_id"],
        $userId,
        $defectId,
        $defectId . " is ready for retest",
        $row["title"]
    );

    // Record project activity.
    defect_log_activity(
        $pdo,
        $projectId,
        $userId,
        "marked-fixed",
        $defectId,
        $row["title"]
    );

    project_work_history_complete($pdo, $projectId, "defect", $defectId);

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
        "Unable to mark the defect as fixed.",
        500
    );
}
