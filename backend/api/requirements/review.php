<?php

require_once __DIR__ . "/../projects/work-history.php";

function review_requirement(
    $pdo,
    $projectId,
    $requirementId,
    $decision,
    $reason = null
) {
    project_work_history_ensure($pdo);
    $userId = $_SESSION["user_id"];

    $pdo->beginTransaction();

    // Lock the requirement during the decision.
    $stmt = $pdo->prepare(
        "SELECT id, title, status, assignee_id
         FROM specifications
         WHERE project_id = ?
         AND public_id = ?
         FOR UPDATE"
    );

    $stmt->execute([
        $projectId,
        $requirementId
    ]);

    $requirement = $stmt->fetch();

    if (!$requirement) {

        $pdo->rollBack();

        api_error(
            "not_found",
            "Requirement not found.",
            404
        );
    }

    require_assigned_to_current_user(
        $pdo,
        $requirement["assignee_id"],
        "requirements",
        $member
    );

    $internalId = $requirement["id"];

    $currentStatus = requirement_status(
        $requirement["status"]
    );

    // Prevent duplicate decisions.
    if ($currentStatus === $decision) {

        $pdo->rollBack();

        api_error(
            "conflict",
            "This requirement is already $decision.",
            409
        );
    }

    // A requirement with approved scenarios cannot be rejected.
    if ($decision === "rejected") {

        $stmt = $pdo->prepare(
            "SELECT id
             FROM scenarios
             WHERE project_id = ?
             AND requirement_id = ?
             AND status = 'approved'
             LIMIT 1"
        );

        $stmt->execute([
            $projectId,
            $internalId
        ]);

        if ($stmt->fetch()) {

            $pdo->rollBack();

            api_error(
                "conflict",
                "This requirement has approved scenarios and cannot be rejected.",
                409
            );
        }
    }

    // Update the requirement's current decision.
    $stmt = $pdo->prepare(
        "UPDATE specifications
         SET status = ?,
             rejection_reason = ?,
             decided_by = ?,
             decided_at = NOW()
         WHERE id = ?"
    );

    $stmt->execute([
        $decision,
        $reason,
        $userId,
        $internalId
    ]);

    // Remove previous current-decision records.
    $stmt = $pdo->prepare(
        "DELETE FROM approved_specifications
         WHERE specification_id = ?"
    );

    $stmt->execute([$internalId]);

    $stmt = $pdo->prepare(
        "DELETE FROM declined_specifications
         WHERE specification_id = ?"
    );

    $stmt->execute([$internalId]);

    // Save the new decision.
    if ($decision === "approved") {

        $stmt = $pdo->prepare(
            "INSERT INTO approved_specifications (
                specification_id,
                approved_by,
                approved_at
            )
            VALUES (?, ?, NOW())"
        );

        $stmt->execute([
            $internalId,
            $userId
        ]);

    } else {

        $stmt = $pdo->prepare(
            "INSERT INTO declined_specifications (
                specification_id,
                declined_by,
                declined_at,
                reason
            )
            VALUES (?, ?, NOW(), ?)"
        );

        $stmt->execute([
            $internalId,
            $userId,
            $reason
        ]);
    }

    // Preserve the decision in requirement history.
    $stmt = $pdo->prepare(
        "INSERT INTO item_history (
            project_id,
            item_type,
            item_id,
            actor_type,
            actor_id,
            action,
            note,
            created_at
        )
        VALUES (?, 'requirement', ?, 'person', ?, ?, ?, NOW())"
    );

    $stmt->execute([
        $projectId,
        $internalId,
        $userId,
        $decision,
        $reason
    ]);

    // Record project activity.
    $stmt = $pdo->prepare(
        "INSERT INTO activity_logs (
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
        VALUES (?, 'person', ?, 'requirement', ?,
                'requirement', ?, ?, NOW())"
    );

    $stmt->execute([
        $projectId,
        $userId,
        $decision,
        $requirementId,
        $requirement["title"]
    ]);

    project_work_history_complete(
        $pdo,
        $projectId,
        "requirement",
        $requirementId
    );

    $pdo->commit();
}
