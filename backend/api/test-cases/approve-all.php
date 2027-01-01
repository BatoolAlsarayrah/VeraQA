<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/../projects/work-history.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "approve");
    project_work_history_ensure($pdo);

if (!in_array("approve-all", $member["capabilities"], true)) {
    api_error(
        "forbidden",
        "Bulk approval is turned off in Project settings. Approve each item on its own.",
        403
    );
}

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Find and lock approved parent scenarios.

    $stmt = $pdo->prepare("
        SELECT id
        FROM scenarios
        WHERE project_id = ?
        AND status = 'approved'
        ORDER BY id ASC
        FOR UPDATE
    ");

    $stmt->execute([$projectId]);

    $scenarios = $stmt->fetchAll();

    // Find pending test cases for each approved scenario.

    $findCases = $pdo->prepare("
        SELECT id, public_id, title
        FROM test_cases
        WHERE project_id = ?
        AND scenario_id = ?
        AND (? = 1 OR assignee_id = ?)
        AND status = 'pending-review'
        ORDER BY id ASC
        FOR UPDATE
    ");

    // Prepare the approval statement.

    $approveCase = $pdo->prepare("
        UPDATE test_cases
        SET status = 'approved',
            rejection_reason = NULL,
            updated_at = NOW()
        WHERE id = ?
        AND project_id = ?
    ");

    // Prepare the history statement.

    $insertHistory = $pdo->prepare("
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
            'approved', NULL
        )
    ");

    // Prepare the activity statement.

    $insertActivity = $pdo->prepare("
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
            'test-case', 'approved',
            'test-case', ?, ?
        )
    ");

    $approved = [];

    foreach ($scenarios as $scenario) {

        $findCases->execute([
            $projectId,
            $scenario["id"],
            in_array("manage", $member["capabilities"], true) ? 1 : 0,
            $userId
        ]);

        $testCases = $findCases->fetchAll();

        foreach ($testCases as $testCase) {

            $approveCase->execute([
                $testCase["id"],
                $projectId
            ]);

            $insertHistory->execute([
                $projectId,
                $testCase["id"],
                $userId
            ]);

            $insertActivity->execute([
                $projectId,
                $userId,
                $testCase["public_id"],
                $testCase["title"]
            ]);

            project_work_history_complete(
                $pdo,
                $projectId,
                "test-case",
                $testCase["public_id"]
            );

            $approved[] = $testCase["public_id"];
        }
    }

    $pdo->commit();

    sort($approved, SORT_NATURAL);

    json_response([
        "approved" => $approved
    ]);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Bulk test case approval error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}
