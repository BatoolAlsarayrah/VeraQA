<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/../projects/work-history.php";

/** @var string $projectId */
/** @var string $testCaseId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "approve");
    project_work_history_ensure($pdo);

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Find and lock the test case.

    $stmt = $pdo->prepare("
        SELECT id, title, status
        FROM test_cases
        WHERE project_id = ?
        AND public_id = ?
        FOR UPDATE
    ");

    $stmt->execute([
        $projectId,
        $testCaseId
    ]);

    $testCase = $stmt->fetch();

    if (!$testCase) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Test case not found.",
            404
        );
    }

    // Prevent returning a pending test case to review.

    if ($testCase["status"] === "pending-review") {

        $pdo->rollBack();

        api_error(
            "conflict",
            "This test case is already pending review.",
            409
        );
    }

    // Check whether the test case belongs to any run.

    $stmt = $pdo->prepare("
        SELECT e.id
        FROM test_run_entries e
        JOIN test_runs r
            ON r.id = e.run_id
        WHERE e.test_case_id = ?
        AND r.project_id = ?
        LIMIT 1
        FOR UPDATE
    ");

    $stmt->execute([
        $testCase["id"],
        $projectId
    ]);

    if ($stmt->fetch()) {

        $pdo->rollBack();

        api_error(
            "conflict",
            "This test case belongs to a test run and cannot be returned to review.",
            409
        );
    }

    // Return the test case to pending review.

    $stmt = $pdo->prepare("
        UPDATE test_cases
        SET status = 'pending-review',
            rejection_reason = NULL,
            updated_at = NOW()
        WHERE id = ?
        AND project_id = ?
    ");

    $stmt->execute([
        $testCase["id"],
        $projectId
    ]);

    // Record history.

    $stmt = $pdo->prepare("
        INSERT INTO item_history (
            project_id,
            item_type,
            item_id,
            actor_type,
            actor_id,
            action,
            note
        )
        VALUES (
            ?, 'test-case', ?, 'person', ?,
            'returned-to-review', NULL
        )
    ");

    $stmt->execute([
        $projectId,
        $testCase["id"],
        $userId
    ]);

    // Record project activity.

    $stmt = $pdo->prepare("
        INSERT INTO activity_logs (
            project_id,
            actor_type,
            actor_id,
            type,
            action,
            item_type,
            item_id,
            item_title
        )
        VALUES (
            ?, 'person', ?,
            'test-case', 'returned-to-review',
            'test-case', ?, ?
        )
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $testCaseId,
        $testCase["title"]
    ]);

    project_work_history_reopen($pdo, $projectId, "test-case", $testCaseId);

    $pdo->commit();

    $returnTestCaseDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Test case return to review error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}
