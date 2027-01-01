<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/../projects/work-history.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $requirementId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);
    require_capability($member, "approve");
    project_work_history_ensure($pdo);

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    $stmt = $pdo->prepare("
        SELECT id, title, status
        FROM specifications
        WHERE project_id = ?
        AND public_id = ?
        FOR UPDATE
    ");

    $stmt->execute([$projectId, $requirementId]);
    $requirement = $stmt->fetch();

    if (!$requirement) {
        $pdo->rollBack();
        api_error("not_found", "Requirement not found.", 404);
    }

    $internalId = $requirement["id"];

    if (requirement_status($requirement["status"]) === "pending-review") {
        $pdo->rollBack();
        api_error(
            "conflict",
            "This requirement is already pending review.",
            409
        );
    }

    $stmt = $pdo->prepare("
        SELECT id
        FROM scenarios
        WHERE project_id = ?
        AND requirement_id = ?
        AND status = 'approved'
        LIMIT 1
    ");

    $stmt->execute([$projectId, $internalId]);

    if ($stmt->fetch()) {
        $pdo->rollBack();
        api_error(
            "conflict",
            "This requirement has approved scenarios and cannot be returned to review.",
            409
        );
    }

    $stmt = $pdo->prepare("
        UPDATE specifications
        SET status = 'pending-review',
            rejection_reason = NULL,
            decided_by = NULL,
            decided_at = NULL
        WHERE id = ?
    ");

    $stmt->execute([$internalId]);

    $stmt = $pdo->prepare("
        DELETE FROM approved_specifications
        WHERE specification_id = ?
    ");

    $stmt->execute([$internalId]);

    $stmt = $pdo->prepare("
        DELETE FROM declined_specifications
        WHERE specification_id = ?
    ");

    $stmt->execute([$internalId]);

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
            'returned-to-review', NULL, NOW()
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
            'returned-to-review', 'requirement',
            ?, ?, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $requirementId,
        $requirement["title"]
    ]);

    project_work_history_reopen($pdo, $projectId, "requirement", $requirementId);

    $pdo->commit();

    $returnRequirementDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Requirement return to review error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}
