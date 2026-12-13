<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $requirementId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);
    require_capability($member, "approve");

    $userId = $_SESSION["user_id"];

    $rawBody = file_get_contents("php://input");
    $data = [];

    if (trim($rawBody) !== "") {
        $decoded = json_decode($rawBody);

        if (!is_object($decoded)) {
            api_error("validation", "Invalid request body.", 422);
        }

        $data = (array) $decoded;
    }

    if (array_key_exists("text", $data)) {
        if (
            !is_string($data["text"]) ||
            trim($data["text"]) === "" ||
            strlen(trim($data["text"])) > 65535
        ) {
            api_error(
                "validation",
                "Invalid rewrite text.",
                422,
                ["text" => "Enter valid requirement text."]
            );
        }
    }

    $pdo->beginTransaction();

    $stmt = $pdo->prepare("
        SELECT id, title, description, original_text,
               rewrite_text, status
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
    $currentStatus = requirement_status($requirement["status"]);

    if ($currentStatus === "approved") {
        $pdo->rollBack();

        api_error(
            "conflict",
            "Return it to review before you edit it.",
            409
        );
    }

    if (
        $requirement["rewrite_text"] === null ||
        trim($requirement["rewrite_text"]) === ""
    ) {
        $pdo->rollBack();

        api_error(
            "conflict",
            "This requirement has no suggested rewrite.",
            409
        );
    }

    $text = array_key_exists("text", $data)
        ? trim($data["text"])
        : $requirement["rewrite_text"];

    $originalText = $requirement["original_text"];

    if (
        $originalText === null &&
        $requirement["description"] !== $text
    ) {
        $originalText = $requirement["description"];
    }

    $stmt = $pdo->prepare("
        UPDATE specifications
        SET description = ?,
            original_text = ?,
            rewrite_text = NULL,
            status = 'pending-review',
            rejection_reason = NULL,
            decided_by = NULL,
            decided_at = NULL
        WHERE id = ?
    ");

    $stmt->execute([
        $text,
        $originalText,
        $internalId
    ]);

    $stmt = $pdo->prepare("
        UPDATE requirement_findings
        SET is_resolved = 1,
            resolved_by = ?,
            resolved_at = NOW()
        WHERE requirement_id = ?
        AND is_resolved = 0
    ");

    $stmt->execute([$userId, $internalId]);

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
            'rewrite-accepted', NULL, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $internalId,
        $userId
    ]);

    if ($currentStatus === "rejected") {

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
                'returned-to-review',
                'Returned to review after accepting rewrite.',
                NOW()
            )
        ");

        $stmt->execute([
            $projectId,
            $internalId,
            $userId
        ]);
    }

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
            'rewrite-accepted', 'requirement',
            ?, ?, NOW()
        )
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $requirementId,
        $requirement["title"]
    ]);

    $pdo->commit();

    $returnRequirementDetail = true;

    require __DIR__ . "/detail.php";

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Accept rewrite error: " . $e->getMessage());

    api_error("server_error", "An unexpected error occurred.", 500);
}