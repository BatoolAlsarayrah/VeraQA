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

    require_capability($member, "test");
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

    // Only defects in retest can receive a retest result.
    defect_require_status(
        $pdo,
        $row,
        ["retest"],
        "given a retest result"
    );

    $outcome = $data["outcome"] ?? null;
    $note = $data["note"] ?? null;

    $fields = [];

    // Validate the outcome.
    if (!in_array($outcome, ["passed", "failed"], true)) {
        $fields["outcome"] = "Select passed or failed.";
    }

    // A failed retest requires a note.
    if ($outcome === "failed") {
        if (
            !is_string($note) ||
            trim($note) === "" ||
            strlen($note) > 65535
        ) {
            $fields["note"] = "Provide a valid retest note.";
        }
    }

    if (!empty($fields)) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    // Passed retests do not require a note.
    $note = $outcome === "failed"
        ? trim($note)
        : null;

    $internalId = $row["id"];

    // Determine the new status and history action.
    if ($outcome === "passed") {
        $newStatus = "closed";
        $action = "retest-passed";
    } else {
        $newStatus = "reopened";
        $action = "retest-failed";
    }

    // Save the completed retest attempt.
    defect_add_retest(
        $pdo,
        $internalId,
        $userId,
        $outcome,
        $note
    );

    // Update defect status.
    defect_update_status(
        $pdo,
        $internalId,
        $newStatus
    );

    // Record history.
    defect_add_history(
        $pdo,
        $projectId,
        $internalId,
        $userId,
        $action,
        $newStatus,
        $note
    );

    if ($outcome === "passed") {
        // Notify testers whose blocked tests
        // are now ready to run again.
        defect_notify_blocked_testers(
            $pdo,
            $projectId,
            $internalId,
            $defectId,
            $userId
        );
    } else {
        // Notify the assigned developer.
        defect_notify(
            $pdo,
            $projectId,
            $row["assignee_id"],
            $userId,
            $defectId,
            $defectId . " failed retest and was reopened",
            $row["title"]
        );
    }

    // Record project activity.
    defect_log_activity(
        $pdo,
        $projectId,
        $userId,
        $action,
        $defectId,
        $row["title"]
    );

    if ($action === "retest-failed") {
        project_work_history_reopen($pdo, $projectId, "defect", $defectId);
    }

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
        "Unable to record the defect retest.",
        500
    );
}
