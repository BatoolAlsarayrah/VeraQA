<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../config/storage.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */
/** @var string $attachmentId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    $sql = "
        SELECT
            a.file_path,
            a.file_name,
            a.mime_type,
            d.assignee_id
        FROM defect_attachments a
        JOIN defects d
            ON d.id = a.defect_id
            AND d.project_id = a.project_id
        WHERE a.id = ?
            AND a.project_id = ?
            AND a.defect_id IS NOT NULL
    ";
    $params = [$attachmentId, $projectId];

    if (
        in_array("fix", $member["capabilities"], true) &&
        !in_array("workspace", $member["capabilities"], true)
    ) {
        $sql .= " AND d.assignee_id = ?";
        $params[] = $_SESSION["user_id"];
    }

    $sql .= " LIMIT 1";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $attachment = $stmt->fetch();

    if (!$attachment) {
        api_error("not_found", "Attachment not found.", 404);
    }

    $projectDirectory = realpath(
        DEFECT_ATTACHMENT_DIRECTORY
            . DIRECTORY_SEPARATOR
            . (string)(int)$projectId
    );
    $filePath = realpath($attachment["file_path"]);

    if (
        $projectDirectory === false ||
        $filePath === false ||
        strpos($filePath, $projectDirectory . DIRECTORY_SEPARATOR) !== 0 ||
        !is_file($filePath) ||
        !is_readable($filePath)
    ) {
        api_error("not_found", "Attachment not found.", 404);
    }

    $mimeType = (new finfo(FILEINFO_MIME_TYPE))->file($filePath);
    $allowedTypes = ["image/png", "image/jpeg", "video/mp4", "video/webm"];

    if (
        !in_array($mimeType, $allowedTypes, true) ||
        $mimeType !== $attachment["mime_type"]
    ) {
        api_error("not_found", "Attachment not found.", 404);
    }

    $fileSize = filesize($filePath);
    $stream = @fopen($filePath, "rb");

    if ($fileSize === false || $stream === false) {
        api_error("not_found", "Attachment not found.", 404);
    }

    $start = 0;
    $end = $fileSize - 1;
    $status = 200;
    $range = trim($_SERVER["HTTP_RANGE"] ?? "");

    if ($range !== "") {
        if (
            $fileSize === 0 ||
            !preg_match('/^bytes=(\d*)-(\d*)$/D', $range, $matches) ||
            ($matches[1] === "" && $matches[2] === "")
        ) {
            fclose($stream);
            header("Content-Range: bytes */" . (string)$fileSize);
            api_error("invalid_range", "Requested byte range is not satisfiable.", 416);
        }

        if ($matches[1] === "") {
            $suffixLength = (int)$matches[2];
            if ($suffixLength <= 0) {
                fclose($stream);
                header("Content-Range: bytes */" . (string)$fileSize);
                api_error("invalid_range", "Requested byte range is not satisfiable.", 416);
            }
            $start = max(0, $fileSize - $suffixLength);
        } else {
            $start = (int)$matches[1];
            if ($matches[2] !== "") {
                $end = min((int)$matches[2], $fileSize - 1);
            }
        }

        if ($start >= $fileSize || $start > $end) {
            fclose($stream);
            header("Content-Range: bytes */" . (string)$fileSize);
            api_error("invalid_range", "Requested byte range is not satisfiable.", 416);
        }

        $status = 206;
    }
// Clear any previous output to prevent binary file corruption.
while (ob_get_level() > 0) {
    if (!ob_end_clean()) {
        break;
    }
}

if (headers_sent($sourceFile, $sourceLine)) {
    fclose($stream);
    throw new RuntimeException(
        "Unexpected output at $sourceFile:$sourceLine"
    );
}

// Release the session lock before streaming.
session_write_close();
    $contentLength = $end - $start + 1;
    http_response_code($status);
    header("Content-Type: " . $mimeType);
    header("Content-Length: " . (string)$contentLength);
    header("Accept-Ranges: bytes");
    if ($status === 206) {
        header(
            "Content-Range: bytes " . (string)$start . "-" . (string)$end
                . "/" . (string)$fileSize
        );
    }
    header(
        "Content-Disposition: inline; filename=\"evidence\"; filename*=UTF-8''"
            . rawurlencode($attachment["file_name"])
    );
    header("Cache-Control: private, no-store, max-age=0");
    header("Pragma: no-cache");
    header("X-Content-Type-Options: nosniff");

    if ($start > 0) {
        fseek($stream, $start);
    }

    $remaining = $contentLength;
    while ($remaining > 0 && !feof($stream)) {
        $chunk = fread($stream, min(1024 * 1024, $remaining));
        if ($chunk === false || $chunk === "") {
            break;
        }
        echo $chunk;
        $remaining -= strlen($chunk);
    }

    fclose($stream);
    exit;

} catch (Throwable $e) {
    error_log("Attachment download error: " . $e->getMessage());
    api_error("server_error", "Unable to load the attachment.", 500);
}
