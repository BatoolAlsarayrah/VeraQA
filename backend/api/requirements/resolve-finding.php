<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $requirementId */
/** @var string $findingNumber */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);
    require_capability($member, "approve");

    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    $stmt = $pdo->prepare("
        SELECT id, title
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

    $stmt = $pdo->prepare("
        SELECT id, is_resolved
        FROM requirement_findings
        WHERE requirement_id = ?
        AND finding_number = ?
        FOR UPDATE
    ");

    $stmt->execute([
        $internalId,
        $findingNumber
    ]);

    $finding = $stmt->fetch();

    if (!$finding) {
        $pdo->rollBack();
        api_error("not_found", "Finding not found.", 404);
    }

    if ((int) $finding["is_resolved"] === 0) {

        $stmt = $pdo->prepare("
            UPDATE requirement_findings
            SET is_resolved = 1,
                resolved_by = ?,
                resolved_at = NOW()
            WHERE id = ?
        ");

        $stmt->execute([
            $userId,
            $finding["id"]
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
                'finding-resolved', ?, NOW()
            )
        ");

        $stmt->execute([
            $projectId,
            $internalId,
            $userId,
            "Finding #$findingNumber resolved."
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
                'finding-resolved', 'requirement',
                ?, ?, NOW()
            )
        ");

        $stmt->execute([
            $projectId,
            $userId,
            $requirementId,
            $requirement["title"]
        ]);
    }

    $pdo->commit();

    $returnRequirementDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Resolve finding error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}