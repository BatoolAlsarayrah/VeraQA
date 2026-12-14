<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $runNumber */

if ($_SERVER["REQUEST_METHOD"] !== "PATCH") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "manage");

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (
        !is_array($data)
        || ($data["status"] ?? null) !== "closed"
    ) {

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "status" => "The status must be closed."
            ]
        );
    }

    $pdo->beginTransaction();

    // Find and lock the run.

    $stmt = $pdo->prepare("
        SELECT id, status
        FROM test_runs
        WHERE project_id = ?
        AND run_number = ?
        FOR UPDATE
    ");

    $stmt->execute([
        $projectId,
        $runNumber
    ]);

    $run = $stmt->fetch();

    if (!$run) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Test run not found.",
            404
        );
    }

    if ($run["status"] === "closed") {

        $pdo->rollBack();

        api_error(
            "conflict",
            "This test run is already closed.",
            409
        );
    }

    // Close the run.

    $stmt = $pdo->prepare("
        UPDATE test_runs
        SET status = 'closed',
            closed_at = NOW()
        WHERE id = ?
        AND project_id = ?
    ");

    $stmt->execute([
        $run["id"],
        $projectId
    ]);

    $updatedRun = run_full(
        $pdo,
        $projectId,
        $runNumber
    );

    $pdo->commit();

    json_response($updatedRun);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Close test run error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}