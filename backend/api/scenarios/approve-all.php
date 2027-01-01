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

    // Lock approved parent requirements first.

    $stmt = $pdo->prepare("
        SELECT id
        FROM specifications
        WHERE project_id = ?
        AND status = 'approved'
        ORDER BY id ASC
        FOR UPDATE
    ");

    $stmt->execute([$projectId]);

    $approvedRequirements = $stmt->fetchAll();

    $approved = [];

    // Prepare statements for bulk approval.

    $findScenarios = $pdo->prepare("
        SELECT id, public_id, title
        FROM scenarios
        WHERE project_id = ?
        AND requirement_id = ?
        AND (? = 1 OR assignee_id = ?)
        AND status = 'pending-review'
        ORDER BY id ASC
        FOR UPDATE
    ");

    $updateScenario = $pdo->prepare("
        UPDATE scenarios
        SET status = 'approved',
            rejection_reason = NULL,
            updated_at = NOW()
        WHERE id = ?
    ");

    $insertHistory = $pdo->prepare("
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
            ?, 'approved', NULL, NOW()
        )
    ");

    $insertActivity = $pdo->prepare("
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
            'approved', 'scenario',
            ?, ?, NOW()
        )
    ");

    // Approve pending scenarios under approved requirements.

    foreach ($approvedRequirements as $requirement) {

        $findScenarios->execute([
            $projectId,
            $requirement["id"],
            in_array("manage", $member["capabilities"], true) ? 1 : 0,
            $userId
        ]);

        $scenarios = $findScenarios->fetchAll();

        foreach ($scenarios as $scenario) {

            $updateScenario->execute([
                $scenario["id"]
            ]);

            $insertHistory->execute([
                $projectId,
                $scenario["id"],
                $userId
            ]);

            $insertActivity->execute([
                $projectId,
                $userId,
                $scenario["public_id"],
                $scenario["title"]
            ]);

            project_work_history_complete(
                $pdo,
                $projectId,
                "scenario",
                $scenario["public_id"]
            );

            $approved[] = $scenario["public_id"];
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

    error_log("Scenario bulk approval error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}
