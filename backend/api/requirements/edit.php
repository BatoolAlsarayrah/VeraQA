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

    $title = $data["title"] ?? null;
    $text = $data["text"] ?? null;
    $section = $data["section"] ?? null;
    $type = $data["type"] ?? null;

    $errors = [];

    // Validate the submitted fields.

    if (
        !is_string($title) ||
        trim($title) === "" ||
        mb_strlen($title) > 255
    ) {
        $errors["title"] =
            "Enter a title of up to 255 characters.";
    }

    if (
        !is_string($text) ||
        trim($text) === "" ||
        strlen($text) > 65535
    ) {
        $errors["text"] =
            "Enter valid requirement text.";
    }

    if (
        !is_string($section) ||
        trim($section) === "" ||
        mb_strlen($section) > 255
    ) {
        $errors["section"] =
            "Enter a section of up to 255 characters.";
    }

    if (!in_array(
        $type,
        ["functional", "non-functional"],
        true
    )) {
        $errors["type"] =
            "Select a valid requirement type.";
    }

    if (!empty($errors)) {

        api_error(
            "validation",
            "Check the highlighted fields, then try again.",
            422,
            $errors
        );
    }

    $title = trim($title);
    $text = trim($text);
    $section = trim($section);

    $pdo->beginTransaction();

    // Find and lock the requirement.

    $stmt = $pdo->prepare(
        "SELECT id, status, description, original_text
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

    $currentStatus = requirement_status(
        $requirement["status"]
    );

    // Approved requirements cannot be edited.

    if ($currentStatus === "approved") {

        $pdo->rollBack();

        api_error(
            "conflict",
            "Return it to review before you edit it.",
            409
        );
    }

    // Update the requirement and return it to review.
    $originalText = $requirement["original_text"];
        if(
            $originalText === null &&
            $requirement["description"] !== $text
        ) {
            $originalText = $requirement["description"];
        }
    $stmt = $pdo->prepare("
    UPDATE specifications
    SET
        title = ?,
        description = ?,
        original_text = ?,
        source_section = ?,
        category = ?,
        type = ?,
        status = 'pending-review',
        rejection_reason = NULL,
        decided_by = NULL,
        decided_at = NULL
    WHERE id = ?
");

    $stmt->execute([
        $title,
        $text,
        $originalText,
        $section,
        mb_substr($section, 0, 50),
        $type,
        $internalId
    ]);
    // Remove previous decision records.

    $stmt = $pdo->prepare(
        "DELETE FROM declined_specifications
         WHERE specification_id = ?"
    );

    $stmt->execute([$internalId]);

    $stmt = $pdo->prepare(
        "DELETE FROM approved_specifications
         WHERE specification_id = ?"
    );

    $stmt->execute([$internalId]);

    // Record the edit in requirement history.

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
            ?, 'edited', NULL, NOW()
        )"
    );

    $stmt->execute([
        $projectId,
        $internalId,
        $userId
    ]);

    // Record the edit in project activity.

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

    $stmt->execute([
        $projectId,
        $userId,
        $requirementId,
        $title
    ]);

    // Record the status transition if previously rejected.

    if ($currentStatus === "rejected") {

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
                ?, 'returned-to-review', ?, NOW()
            )"
        );

        $stmt->execute([
            $projectId,
            $internalId,
            $userId,
            "Returned to review after editing."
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
        "Requirement edit error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "A server error occurred.",
        500
    );
}