<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */
/** @var string $scenarioId */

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

    // Validate priority.

    if (
        !is_array($data) ||
        !array_key_exists("priority", $data) ||
        (
            $data["priority"] !== null &&
            !in_array(
                $data["priority"],
                ["critical", "high", "medium", "low"],
                true
            )
        )
    ) {
        api_error(
            "validation",
            "Invalid priority.",
            422,
            ["priority" => "Select a valid priority."]
        );
    }

    $priority = $data["priority"];

    $pdo->beginTransaction();

    // Find and lock the scenario.

    $stmt = $pdo->prepare("
        SELECT id, title, priority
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

    // Only update if the priority changed.

    if ($scenario["priority"] !== $priority) {

        $stmt = $pdo->prepare("
            UPDATE scenarios
            SET priority = ?,
                updated_at = NOW()
            WHERE id = ?
        ");

        $stmt->execute([$priority, $internalId]);

        $oldPriority = $scenario["priority"] ?? "not set";
        $newPriority = $priority ?? "not set";

        $note = "Priority changed from $oldPriority to $newPriority.";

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
                ?, 'priority-set', ?, NOW()
            )
        ");

        $stmt->execute([
            $projectId,
            $internalId,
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
                item_title,
                created_at
            )
            VALUES (
                ?, 'person', ?, 'scenario',
                'priority-set', 'scenario',
                ?, ?, NOW()
            )
        ");

        $stmt->execute([
            $projectId,
            $userId,
            $scenarioId,
            $scenario["title"]
        ]);
    }

    $pdo->commit();

    $returnScenarioDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Scenario priority error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}