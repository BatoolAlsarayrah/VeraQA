<?php

require_once __DIR__ . "/../projects/work-history.php";

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../requirements/helpers.php";

function review_scenario(
    $pdo,
    $projectId,
    $scenarioId,
    $decision,
    $reason = null
) {
    project_work_history_ensure($pdo);
    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Find the scenario and its parent requirement.

    $stmt = $pdo->prepare("
        SELECT id, requirement_id
        FROM scenarios
        WHERE project_id = ?
        AND public_id = ?
    ");

    $stmt->execute([$projectId, $scenarioId]);
    $scenario = $stmt->fetch();

    if (!$scenario) {
        $pdo->rollBack();
        api_error("not_found", "Scenario not found.", 404);
    }

    // Lock the parent requirement first.

    $stmt = $pdo->prepare("
        SELECT status
        FROM specifications
        WHERE id = ?
        AND project_id = ?
        FOR UPDATE
    ");

    $stmt->execute([
        $scenario["requirement_id"],
        $projectId
    ]);

    $requirement = $stmt->fetch();

    // Lock the scenario.

    $stmt = $pdo->prepare("
        SELECT id, title, status, assignee_id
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

    require_assigned_to_current_user(
        $pdo,
        $scenario["assignee_id"],
        "scenarios",
        $member
    );

    $internalId = $scenario["id"];

    // Prevent duplicate decisions.

    if ($scenario["status"] === $decision) {
        $pdo->rollBack();

        api_error(
            "conflict",
            "This scenario is already $decision.",
            409
        );
    }

    // Only scenarios with approved requirements
    // can be approved.

    if ($decision === "approved") {

        if (
            !$requirement ||
            requirement_status($requirement["status"]) !== "approved"
        ) {
            $pdo->rollBack();

            api_error(
                "conflict",
                "The parent requirement must be approved first.",
                409
            );
        }
    }

    // Prevent rejection if approved test cases exist.

    if ($decision === "rejected") {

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
                "This scenario has approved test cases and cannot be rejected.",
                409
            );
        }
    }

    // Update the scenario.

    $stmt = $pdo->prepare("
        UPDATE scenarios
        SET status = ?,
            rejection_reason = ?,
            updated_at = NOW()
        WHERE id = ?
    ");

    $stmt->execute([
        $decision,
        $reason,
        $internalId
    ]);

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
            ?, ?, ?, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $internalId,
        $userId,
        $decision,
        $reason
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
            ?, 'scenario', ?, ?, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $decision,
        $scenarioId,
        $scenario["title"]
    ]);

    project_work_history_complete(
        $pdo,
        $projectId,
        "scenario",
        $scenarioId
    );

    $pdo->commit();
}
