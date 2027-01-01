<?php

require_once __DIR__ . "/../projects/work-history.php";

require_once __DIR__ . "/../bootstrap.php";

function review_test_case(
    $pdo,
    $projectId,
    $testCaseId,
    $decision,
    $reason = null
) {
    project_work_history_ensure($pdo);
    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Find the parent scenario.

    $stmt = $pdo->prepare("
        SELECT id, scenario_id
        FROM test_cases
        WHERE project_id = ?
        AND public_id = ?
    ");

    $stmt->execute([
        $projectId,
        $testCaseId
    ]);

    $initial = $stmt->fetch();

    if (!$initial) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Test case not found.",
            404
        );
    }

    // Lock the parent scenario first.

    $stmt = $pdo->prepare("
        SELECT status
        FROM scenarios
        WHERE id = ?
        AND project_id = ?
        FOR UPDATE
    ");

    $stmt->execute([
        $initial["scenario_id"],
        $projectId
    ]);

    $scenario = $stmt->fetch();

    if (!$scenario) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Parent scenario not found.",
            404
        );
    }

    // Lock the test case.

    $stmt = $pdo->prepare("
        SELECT id, title, status, assignee_id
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

    require_assigned_to_current_user(
        $pdo,
        $testCase["assignee_id"],
        "test cases",
        $member
    );

    // Prevent repeating the same decision.

    if ($testCase["status"] === $decision) {

        $pdo->rollBack();

        api_error(
            "conflict",
            "This test case is already $decision.",
            409
        );
    }

    // Approval requires an approved parent scenario.

    if (
        $decision === "approved" &&
        $scenario["status"] !== "approved"
    ) {

        $pdo->rollBack();

        api_error(
            "conflict",
            "The parent scenario must be approved first.",
            409
        );
    }

    // Prevent rejection if execution results exist.

    if ($decision === "rejected") {

        $stmt = $pdo->prepare("
            SELECT e.id
            FROM test_run_entries e
            JOIN test_runs r
                ON r.id = e.run_id
            WHERE e.test_case_id = ?
            AND r.project_id = ?
            AND e.result <> 'not-run'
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
                "This test case has recorded execution results and cannot be rejected.",
                409
            );
        }
    }

    // Update the review status.

    $rejectionReason = $decision === "rejected"
        ? $reason
        : null;

    $stmt = $pdo->prepare("
        UPDATE test_cases
        SET status = ?,
            rejection_reason = ?,
            updated_at = NOW()
        WHERE id = ?
        AND project_id = ?
    ");

    $stmt->execute([
        $decision,
        $rejectionReason,
        $testCase["id"],
        $projectId
    ]);

    // Record review history.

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
        VALUES (?, 'test-case', ?, 'person', ?, ?, ?)
    ");

    $stmt->execute([
        $projectId,
        $testCase["id"],
        $userId,
        $decision,
        $rejectionReason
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
            'test-case', ?,
            'test-case', ?, ?
        )
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $decision,
        $testCaseId,
        $testCase["title"]
    ]);

    project_work_history_complete(
        $pdo,
        $projectId,
        "test-case",
        $testCaseId
    );

    $pdo->commit();
}
