<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../config/storage.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */
/** @var string $attachmentId */

if ($_SERVER["REQUEST_METHOD"] !== "DELETE") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    $stmt = $pdo->prepare("
        SELECT a.file_path, d.assignee_id
        FROM defect_attachments a
        JOIN defects d
            ON d.id = a.defect_id
            AND d.project_id = a.project_id
        WHERE a.id = ?
            AND a.project_id = ?
            AND a.defect_id IS NOT NULL
        LIMIT 1
    ");
    $stmt->execute([$attachmentId, $projectId]);
    $attachment = $stmt->fetch();

    if (!$attachment) {
        api_error("not_found", "Attachment not found.", 404);
    }

    $canDeleteAsQa = in_array("test", $member["capabilities"], true);
    $canDeleteAsDeveloper =
        in_array("fix", $member["capabilities"], true) &&
        (string)$attachment["assignee_id"] === (string)$_SESSION["user_id"];

    if (!$canDeleteAsQa && !$canDeleteAsDeveloper) {
        api_error("not_found", "Attachment not found.", 404);
    }

    $delete = $pdo->prepare("
        DELETE FROM defect_attachments
        WHERE id = ? AND project_id = ? AND defect_id IS NOT NULL
    ");
    $delete->execute([$attachmentId, $projectId]);

    if ($delete->rowCount() !== 1) {
        api_error("not_found", "Attachment not found.", 404);
    }

    $projectDirectory = realpath(
        DEFECT_ATTACHMENT_DIRECTORY
            . DIRECTORY_SEPARATOR
            . (string)(int)$projectId
    );
    $storedPath = (string)$attachment["file_path"];
    $storedName = basename($storedPath);
    $storedDirectory = realpath(dirname($storedPath));

    // Only remove generated filenames in this project's directory. A missing file
    // does not prevent removing its database record; unexpected paths are logged.
    $pathIsSafe =
        $projectDirectory !== false &&
        $storedDirectory === $projectDirectory &&
        preg_match('/^[a-f0-9]{32}\.(png|jpg|mp4|webm)$/iD', $storedName);

    if ($pathIsSafe) {
        $resolvedPath = realpath($storedPath);
        if (
            $resolvedPath !== false &&
            strpos($resolvedPath, $projectDirectory . DIRECTORY_SEPARATOR) === 0 &&
            is_file($resolvedPath) &&
            !@unlink($resolvedPath)
        ) {
            error_log("Unable to remove attachment file: " . $resolvedPath);
        }
    } else {
        error_log("Skipped removing attachment with unexpected path.");
    }

    http_response_code(204);
    exit;

} catch (Throwable $e) {
    error_log("Attachment deletion error: " . $e->getMessage());
    api_error("server_error", "Unable to delete the attachment.", 500);
}
