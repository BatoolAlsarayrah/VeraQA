<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/analysis.php";
require_once __DIR__ . "/document-text.php";
require_once __DIR__ . "/../n8n-integration.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

$savedPaths = [];
$databaseCommitted = false;

try {

    $member = require_project_member($pdo, $projectId);
    require_capability($member, "upload");

    if (!isset($_FILES["files"])) {

        api_error(
            "validation",
            "Please upload at least one file.",
            422,
            ["files" => "Please upload at least one file."]
        );
    }

    $uploaded = $_FILES["files"];

    // Support both one file and multiple files.
    $names = (array) $uploaded["name"];
    $sizes = (array) $uploaded["size"];
    $errors = (array) $uploaded["error"];
    $temporaryPaths = (array) $uploaded["tmp_name"];

    $allowedTypes = [
        "pdf" => ["application/pdf"],
        "docx" => [
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/zip"
        ],
        "txt" => ["text/plain"]
    ];

    $validatedFiles = [];

    $finfo = new finfo(FILEINFO_MIME_TYPE);

    // Validate every file before saving anything.
    foreach ($names as $i => $originalName) {

        $name = basename(str_replace("\\", "/", $originalName));

        if (
            $errors[$i] === UPLOAD_ERR_INI_SIZE ||
            $errors[$i] === UPLOAD_ERR_FORM_SIZE ||
            $sizes[$i] > 10 * 1024 * 1024
        ) {

            api_error(
                "validation",
                "File is too large.",
                422,
                ["files" => "$name: Maximum file size is 10 MB."]
            );
        }

        if ($errors[$i] !== UPLOAD_ERR_OK) {

            api_error(
                "validation",
                "File upload failed.",
                422,
                ["files" => "$name: Could not upload this file."]
            );
        }

        $extension = strtolower(
            pathinfo($name, PATHINFO_EXTENSION)
        );

        $mime = $finfo->file($temporaryPaths[$i]);

        if (
            !isset($allowedTypes[$extension]) ||
            !in_array($mime, $allowedTypes[$extension], true)
        ) {

            api_error(
                "validation",
                "Invalid file type.",
                422,
                ["files" => "$name: Use a PDF, DOCX or TXT file."]
            );
        }

        if (strlen($name) > 255) {

            api_error(
                "validation",
                "File name is too long.",
                422,
                ["files" => "Maximum file name length is 255 bytes."]
            );
        }

        $validatedFiles[] = [
            "name" => $name,
            "extension" => $extension,
            "temporaryPath" => $temporaryPaths[$i]
        ];
    }

    if (count($validatedFiles) === 0) {

        api_error(
            "validation",
            "Please upload at least one file.",
            422,
            ["files" => "Please upload at least one file."]
        );
    }

    begin_analysis($pdo, $projectId);

    // Store files outside Apache's public htdocs folder.
    require_once __DIR__ . "/../../config/storage.php";

    $uploadDirectory = STORAGE_DIRECTORY . "/srs/" . $projectId;

    if (
        !is_dir($uploadDirectory) &&
        !mkdir($uploadDirectory, 0775, true)
    ) {
        throw new RuntimeException("Could not create upload directory.");
    }

    $files = [];
    $documents = [];

    foreach ($validatedFiles as $file) {

        $storedName = bin2hex(random_bytes(16)) .
                      "." . $file["extension"];

        $filePath = $uploadDirectory . "/" . $storedName;

        if (!move_uploaded_file(
            $file["temporaryPath"],
            $filePath
        )) {
            throw new RuntimeException("Could not save uploaded file.");
        }

        $savedPaths[] = $filePath;

        $pages = extract_srs_document_pages($filePath, $file["extension"]);

        $stmt = $pdo->prepare(
            "INSERT INTO srs_documents (
                project_id,
                created_by,
                name,
                file_path
            )
            VALUES (?, ?, ?, ?)"
        );

        $stmt->execute([
            $projectId,
            $_SESSION["user_id"],
            $file["name"],
            $filePath
        ]);

        $files[] = [
            "documentId" => (string) $pdo->lastInsertId(),
            "name" => $file["name"],
            "source" => "upload"
        ];
        $documents[] = [
            "file" => $file["name"],
            "pages" => $pages
        ];
    }

    $jobId = create_analysis_job(
        $pdo,
        $projectId,
        $files
    );

    $pdo->commit();
    $databaseCommitted = true;

    n8n_dispatch_uploaded_analysis(
        $pdo,
        $jobId,
        $projectId,
        $documents
    );

    json_response(["jobId" => $jobId], 202);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    // Remove saved files if the database operation failed.
    foreach ($databaseCommitted ? [] : $savedPaths as $path) {

        if (is_file($path)) {
            unlink($path);
        }
    }

    error_log("SRS upload error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}
