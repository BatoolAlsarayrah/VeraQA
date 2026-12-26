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

    $title = is_array($data) ? ($data["title"] ?? null) : null;
    if (
        !is_string($title) ||
        trim($title) === "" ||
        mb_strlen(trim($title)) > 255
    ) {
        api_error(
            "validation",
            "Check the highlighted fields, then try again.",
            422,
            ["title" => "Enter a title of up to 255 characters."]
        );
    }

    $title = trim($title);
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        "SELECT id, title
         FROM specifications
         WHERE project_id = ?
         AND public_id = ?
         FOR UPDATE"
    );
    $stmt->execute([$projectId, $requirementId]);
    $requirement = $stmt->fetch();

    if (!$requirement) {
        $pdo->rollBack();
        api_error("not_found", "Requirement not found.", 404);
    }

    $internalId = $requirement["id"];
    if ($requirement["title"] !== $title) {
        $stmt = $pdo->prepare(
            "UPDATE specifications
             SET title = ?
             WHERE id = ?"
        );
        $stmt->execute([$title, $internalId]);

        $note = "Title changed from \"" . $requirement["title"] . "\" to \"" . $title . "\".";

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
                ?, 'edited', ?, NOW()
            )"
        );
        $stmt->execute([$projectId, $internalId, $userId, $note]);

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
                'edited', 'requirement', ?, ?, NOW()
            )"
        );
        $stmt->execute([$projectId, $userId, $requirementId, $title]);
    }

    $pdo->commit();

    $returnRequirementDetail = true;
    require __DIR__ . "/detail.php";

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Requirement title update error: " . $e->getMessage());
    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}
