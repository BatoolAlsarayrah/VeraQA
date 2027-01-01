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

    $stmt = $pdo->prepare("
        SELECT s.id, s.public_id, s.title
        FROM specifications s
        WHERE s.project_id = ?
        AND (? = 1 OR s.assignee_id = ?)
        AND s.status IN ('pending', 'pending-review')
        AND NOT EXISTS (
            SELECT 1
            FROM requirement_findings f
            WHERE f.requirement_id = s.id
            AND f.is_resolved = 0
        )
        ORDER BY s.public_id ASC
        FOR UPDATE
    ");

    $stmt->execute([
        $projectId,
        in_array("manage", $member["capabilities"], true) ? 1 : 0,
        $userId
    ]);

    $requirements = $stmt->fetchAll();

    $approved = [];

    foreach ($requirements as $requirement) {

        $internalId = $requirement["id"];

        $stmt = $pdo->prepare("
            UPDATE specifications
            SET status = 'approved',
                rejection_reason = NULL,
                decided_by = ?,
                decided_at = NOW()
            WHERE id = ?
        ");

        $stmt->execute([
            $userId,
            $internalId
        ]);

        $stmt = $pdo->prepare("
            DELETE FROM declined_specifications
            WHERE specification_id = ?
        ");

        $stmt->execute([$internalId]);

        $stmt = $pdo->prepare("
            DELETE FROM approved_specifications
            WHERE specification_id = ?
        ");

        $stmt->execute([$internalId]);

        $stmt = $pdo->prepare("
            INSERT INTO approved_specifications (
                specification_id,
                approved_by,
                approved_at
            )
            VALUES (?, ?, NOW())
        ");

        $stmt->execute([
            $internalId,
            $userId
        ]);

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
                ?, 'requirement', ?, 'person', ?,
                'approved', NULL, NOW()
            )
        ");

        $stmt->execute([
            $projectId,
            $internalId,
            $userId
        ]);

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
                ?, 'person', ?, 'requirement',
                'approved', 'requirement',
                ?, ?, NOW()
            )
        ");

        $stmt->execute([
            $projectId,
            $userId,
            $requirement["public_id"],
            $requirement["title"]
        ]);

        project_work_history_complete(
            $pdo,
            $projectId,
            "requirement",
            $requirement["public_id"]
        );

        $approved[] = $requirement["public_id"];
    }

    $pdo->commit();

    json_response([
        "approved" => $approved
    ]);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Requirement approve all error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}
