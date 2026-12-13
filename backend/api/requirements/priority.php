<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $requirementId */

if ($_SERVER["REQUEST_METHOD"] !== "PATCH") {

    api_error(
        "method_not_allowed",
        "This request method is not allowed.",
        405
    );
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "approve");

    $userId = $_SESSION["user_id"];

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    $validPriorities = [
        "critical",
        "high",
        "medium",
        "low"
    ];

    if (
        !is_array($data) ||
        !array_key_exists("priority", $data) ||
        (
            $data["priority"] !== null &&
            !in_array(
                $data["priority"],
                $validPriorities,
                true
            )
        )
    ) {

        api_error(
            "validation",
            "Check the highlighted fields, then try again.",
            422,
            [
                "priority" => "Select a valid priority."
            ]
        );
    }

    $priority = $data["priority"];

    $pdo->beginTransaction();

    // Find and lock the requirement.

    $stmt = $pdo->prepare(
        "SELECT id, title, priority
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

    $internalId = $requirement["id"];

    // Only record an actual priority change.

    if ($requirement["priority"] !== $priority) {

        $stmt = $pdo->prepare(
            "UPDATE specifications
             SET priority = ?
             WHERE id = ?"
        );

        $stmt->execute([
            $priority,
            $internalId
        ]);

        $oldPriority =
            $requirement["priority"] ?? "not set";

        $newPriority = $priority ?? "not set";

        $note =
            "Priority changed from $oldPriority to $newPriority.";

        // Record requirement history.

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
            VALUES (
                ?, 'requirement', ?, 'person',
                ?, 'priority-set', ?, NOW()
            )"
        );

        $stmt->execute([
            $projectId,
            $internalId,
            $userId,
            $note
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
            VALUES (
                ?, 'person', ?, 'requirement',
                'priority-set', 'requirement', ?, ?, NOW()
            )"
        );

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

    error_log(
        "Requirement priority error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}