<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/../projects/work-history.php";

/** @var string $projectId */
/** @var string $scenarioId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "approve");
    project_work_history_ensure($pdo);

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Find and lock the scenario.

    $stmt = $pdo->prepare("
        SELECT id, title, status
        FROM scenarios
        WHERE project_id = ?
        AND public_id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId, $scenarioId]);

    $scenario = $stmt->fetch();

    if (!$scenario) {
        $pdo->rollBack();

        api_error("not_found", "Scenario not found.", 404);
    }

    $internalId = $scenario["id"];

    // Prevent returning an already pending scenario.

    if ($scenario["status"] === "pending-review") {
        $pdo->rollBack();

        api_error(
            "conflict",
            "This scenario is already pending review.",
            409
        );
    }

    // Check for approved test cases.

    $stmt = $pdo->prepare("
        SELECT id
        FROM test_cases
        WHERE project_id = ?
        AND scenario_id = ?
        AND status = 'approved'
        LIMIT 1
        FOR UPDATE
    ");

    $stmt->execute([
        $projectId,
        $internalId
    ]);

    if ($stmt->fetch()) {
        $pdo->rollBack();

        api_error(
            "conflict",
            "This scenario has approved test cases and cannot be returned to review.",
            409
        );
    }

    // Return the scenario to pending review.

    $stmt = $pdo->prepare("
        UPDATE scenarios
        SET status = 'pending-review',
            rejection_reason = NULL,
            updated_at = NOW()
        WHERE id = ?
    ");

    $stmt->execute([$internalId]);

    // Record scenario history.

    $stmt = $pdo->prepare("
        INSERT INTO item_history (
            project_id,
            item_type,
            item_id,
            actor_type,
            actor_id,
            action,
            note,
            created_at
        )
        VALUES (
            ?, 'scenario', ?, 'person',
            ?, 'returned-to-review', NULL, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $internalId,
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
            item_title,
            created_at
        )
        VALUES (
            ?, 'person', ?, 'scenario',
            'returned-to-review', 'scenario',
            ?, ?, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $scenarioId,
        $scenario["title"]
    ]);

    project_work_history_reopen($pdo, $projectId, "scenario", $scenarioId);

    $pdo->commit();

    $returnScenarioDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Scenario return to review error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}
