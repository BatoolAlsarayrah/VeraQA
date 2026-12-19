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

    require_capability($member, "test");

    $userId = $_SESSION["user_id"];

    // Validate the uploaded file.
    $file = $_FILES["file"] ?? null;

    if (
        !$file ||
        !isset($file["error"]) ||
        is_array($file["error"])
    ) {
        attachment_validation_error("Choose an image to upload.");
    }

    if ($file["error"] !== UPLOAD_ERR_OK) {
        attachment_validation_error(
            "Unable to upload the image. Maximum size is 10 MB."
        );
    }

    if (!is_uploaded_file($file["tmp_name"])) {
        attachment_validation_error("Invalid uploaded file.");
    }

    $size = filesize($file["tmp_name"]);

    if ($size === false || $size === 0) {
        attachment_validation_error("The uploaded file is empty.");
    }

    if ($size > 10 * 1024 * 1024) {
        attachment_validation_error(
            "The image must not exceed 10 MB."
        );
    }

    // Detect the actual file type.
    $finfo = new finfo(FILEINFO_MIME_TYPE);

    $mimeType = $finfo->file($file["tmp_name"]);

    $allowedTypes = [
        "image/png" => "png",
        "image/jpeg" => "jpg"
    ];

    if (!isset($allowedTypes[$mimeType])) {
        attachment_validation_error(
            "Use a PNG or JPG image."
        );
    }

    // Verify that the file contains image data.
    $imageInfo = @getimagesize($file["tmp_name"]);

    if (
        !$imageInfo ||
        $imageInfo["mime"] !== $mimeType
    ) {
        attachment_validation_error(
            "The uploaded file is not a valid image."
        );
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

    // Create a private project storage directory.
    $directory = DEFECT_ATTACHMENT_DIRECTORY
        . "/" . (int)$projectId;

    if (
        !is_dir($directory) &&
        !mkdir($directory, 0750, true) &&
        !is_dir($directory)
    ) {
        throw new RuntimeException(
            "Unable to create attachment directory."
        );
    }

    // Generate a unique storage name.
    $storedName = bin2hex(random_bytes(16))
        . "." . $allowedTypes[$mimeType];

    $filePath = $directory . "/" . $storedName;

    if (!move_uploaded_file(
        $file["tmp_name"],
        $filePath
    )) {
        throw new RuntimeException(
            "Unable to save uploaded attachment."
        );
    }

    // Save attachment metadata.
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
        VALUES (?, ?, NULL, ?, ?, ?, ?)
    ");

    $stmt->execute([
        $projectId,
        $userId,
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
        "url" => null
    ], 201);

} catch (Throwable $e) {

    // Remove the file if database insertion failed.
    if (
        !$saved &&
        $filePath !== null &&
        is_file($filePath)
    ) {
        unlink($filePath);
    }

    error_log(
        "Attachment upload error: " . $e->getMessage()
    );

    api_error(
        "server_error",
        "Unable to upload the attachment.",
        500
    );
}