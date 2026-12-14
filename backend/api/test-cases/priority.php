<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */
/** @var string $testCaseId */

if ($_SERVER["REQUEST_METHOD"] !== "PATCH") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "approve");

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    $allowedPriorities = [
        "critical",
        "high",
        "medium",
        "low"
    ];

    // Validate the priority.

    if (
        !is_array($data) ||
        !array_key_exists("priority", $data) ||
        (
            $data["priority"] !== null &&
            !in_array(
                $data["priority"],
                $allowedPriorities,
                true
            )
        )
    ) {

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "priority" => "Please select a valid priority."
            ]
        );
    }

    $priority = $data["priority"];

    $pdo->beginTransaction();

    // Find and lock the test case.

    $stmt = $pdo->prepare("
        SELECT id, title, priority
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

    // Only update if the priority actually changed.

    if ($testCase["priority"] !== $priority) {

        $stmt = $pdo->prepare("
            UPDATE test_cases
            SET priority = ?,
                updated_at = NOW()
            WHERE id = ?
            AND project_id = ?
        ");

        $stmt->execute([
            $priority,
            $testCase["id"],
            $projectId
        ]);

        $oldPriority = $testCase["priority"] ?? "not set";

        $newPriority = $priority ?? "not set";

        $note = "Priority changed from $oldPriority to $newPriority.";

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
                'priority-set', ?
            )
        ");

        $stmt->execute([
            $projectId,
            $testCase["id"],
            $userId,
            $note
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
                'test-case', 'priority-set',
                'test-case', ?, ?
            )
        ");

        $stmt->execute([
            $projectId,
            $userId,
            $testCaseId,
            $testCase["title"]
        ]);
    }

    $pdo->commit();

    $returnTestCaseDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Test case priority error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}