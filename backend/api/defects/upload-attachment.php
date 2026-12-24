<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../config/storage.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

function attachment_validation_error($message)
{
    api_error(
        "validation",
        "Please correct the highlighted fields.",
        422,
        ["file" => $message]
    );
}

$filePath = null;
$saved = false;

try {
    $member = require_project_member($pdo, $projectId);
    $userId = $_SESSION["user_id"];
    $linkedDefectId = null;
    $defectPublicId = $_GET["defectId"] ?? null;

    if ($defectPublicId === null) {
        // The existing upload-before-report flow remains available to QA.
        require_capability($member, "test");
    } else {
        if (
            !is_string($defectPublicId) ||
            !preg_match('/^BUG-[0-9]+$/D', $defectPublicId)
        ) {
            api_error("not_found", "Defect not found.", 404);
        }

        $stmt = $pdo->prepare("
            SELECT id, assignee_id
            FROM defects
            WHERE project_id = ?
                AND public_id = ?
            LIMIT 1
        ");
        $stmt->execute([$projectId, $defectPublicId]);
        $defect = $stmt->fetch();

        if (!$defect) {
            api_error("not_found", "Defect not found.", 404);
        }

        $canAddAsQa = in_array("test", $member["capabilities"], true);
        $canAddAsDeveloper =
            in_array("fix", $member["capabilities"], true) &&
            (string)$defect["assignee_id"] === (string)$userId;

        if (!$canAddAsQa && !$canAddAsDeveloper) {
            api_error("not_found", "Defect not found.", 404);
        }

        $linkedDefectId = $defect["id"];
    }

    $file = $_FILES["file"] ?? null;

    if (
        !$file ||
        !isset($file["error"]) ||
        is_array($file["error"])
    ) {
        attachment_validation_error("Choose an image or video to upload.");
    }

    if ($file["error"] !== UPLOAD_ERR_OK) {
        attachment_validation_error(
            "Unable to upload the file. Images may be up to 10 MB and videos up to 50 MB."
        );
    }

    if (!is_uploaded_file($file["tmp_name"])) {
        attachment_validation_error("Invalid uploaded file.");
    }

    $size = filesize($file["tmp_name"]);

    if ($size === false || $size === 0) {
        attachment_validation_error("The uploaded file is empty.");
    }

    $mimeType = (new finfo(FILEINFO_MIME_TYPE))->file($file["tmp_name"]);
    $allowedTypes = [
        "image/png" => "png",
        "image/jpeg" => "jpg",
        "video/mp4" => "mp4",
        "video/webm" => "webm"
    ];

    if (!isset($allowedTypes[$mimeType])) {
        attachment_validation_error("Use a PNG, JPG, MP4, or WebM file.");
    }

    $isVideo = str_starts_with($mimeType, "video/");
    $maxSize = $isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;

    if ($size > $maxSize) {
        attachment_validation_error(
            $isVideo
                ? "The video must not exceed 50 MB."
                : "The image must not exceed 10 MB."
        );
    }

    if (!$isVideo) {
        $imageInfo = @getimagesize($file["tmp_name"]);
        if (!$imageInfo || $imageInfo["mime"] !== $mimeType) {
            attachment_validation_error("The uploaded file is not a valid image.");
        }
    }

    $originalName = basename(
        str_replace("\\", "/", $file["name"])
    );

    if (
        trim($originalName) === "" ||
        mb_strlen($originalName) > 255
    ) {
        attachment_validation_error("Invalid file name.");
    }

    $directory = DEFECT_ATTACHMENT_DIRECTORY
        . "/" . (int)$projectId;

    if (
        !is_dir($directory) &&
        !mkdir($directory, 0750, true) &&
        !is_dir($directory)
    ) {
        throw new RuntimeException("Unable to create attachment directory.");
    }

    $storedName = bin2hex(random_bytes(16))
        . "." . $allowedTypes[$mimeType];
    $filePath = $directory . "/" . $storedName;

    if (!move_uploaded_file($file["tmp_name"], $filePath)) {
        throw new RuntimeException("Unable to save uploaded attachment.");
    }

    $stmt = $pdo->prepare("
        INSERT INTO defect_attachments (
            project_id,
            uploaded_by,
            defect_id,
            file_name,
            file_path,
            file_size,
            mime_type
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        $projectId,
        $userId,
        $linkedDefectId,
        $originalName,
        $filePath,
        $size,
        $mimeType
    ]);

    $attachmentId = $pdo->lastInsertId();
    $saved = true;

    json_response([
        "id" => (string)$attachmentId,
        "name" => $originalName,
        "size" => (int)$size,
        "type" => $mimeType,
        "url" => $linkedDefectId === null
            ? null
            : "/api/projects/"
                . rawurlencode((string)$projectId)
                . "/attachments/"
                . rawurlencode((string)$attachmentId)
    ], 201);

} catch (Throwable $e) {
    if (!$saved && $filePath !== null && is_file($filePath)) {
        unlink($filePath);
    }

    error_log("Attachment upload error: " . $e->getMessage());
    api_error("server_error", "Unable to upload the attachment.", 500);
}
