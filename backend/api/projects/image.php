<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../config/storage.php";
require_once __DIR__ . "/../permissions.php";

/** @var string $projectId */

function ensure_project_images_table($pdo)
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS project_images (
        project_id INT NOT NULL,
        image_path VARCHAR(255) NOT NULL,
        PRIMARY KEY (project_id),
        CONSTRAINT project_images_project_fk FOREIGN KEY (project_id)
            REFERENCES projects(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci");
}

function project_image_error($message)
{
    api_error("validation", "Choose a valid project image.", 422, ["image" => $message]);
}

try {
    $member = require_project_member($pdo, $projectId);
    ensure_project_images_table($pdo);

    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        header("Cache-Control: private, no-store");
        $stmt = $pdo->prepare("SELECT image_path FROM project_images WHERE project_id = ?");
        $stmt->execute([$projectId]);
        $imageName = $stmt->fetchColumn();
        if (!is_string($imageName) || basename($imageName) !== $imageName) {
            http_response_code(404);
            exit;
        }

        $path = PROJECT_IMAGE_DIRECTORY . "/" . (int)$projectId . "/" . $imageName;
        if (!is_file($path)) {
            http_response_code(404);
            exit;
        }
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
        if (!in_array($mime, ["image/jpeg", "image/png", "image/webp"], true)) {
            http_response_code(404);
            exit;
        }
        header("Content-Type: " . $mime);
        header("Content-Length: " . filesize($path));
        header("X-Content-Type-Options: nosniff");
        readfile($path);
        exit;
    }

    require_capability($member, "manage");

    if ($_SERVER["REQUEST_METHOD"] === "DELETE") {
        $stmt = $pdo->prepare("SELECT image_path FROM project_images WHERE project_id = ?");
        $stmt->execute([$projectId]);
        $oldName = $stmt->fetchColumn();
        $stmt = $pdo->prepare("DELETE FROM project_images WHERE project_id = ?");
        $stmt->execute([$projectId]);
        if (is_string($oldName) && basename($oldName) === $oldName) {
            $oldPath = PROJECT_IMAGE_DIRECTORY . "/" . (int)$projectId . "/" . $oldName;
            if (is_file($oldPath)) unlink($oldPath);
        }
        http_response_code(204);
        exit;
    }

    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        api_error("method_not_allowed", "This request method is not allowed.", 405);
    }

    $file = $_FILES["image"] ?? null;
    if (!is_array($file) || ($file["error"] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        project_image_error("Choose a JPG, PNG, or WebP image.");
    }
    if (($file["size"] ?? 0) > 5 * 1024 * 1024) {
        project_image_error("Choose an image smaller than 5 MB.");
    }
    if (!is_uploaded_file($file["tmp_name"] ?? "")) {
        project_image_error("The uploaded image is invalid.");
    }

    $image = @getimagesize($file["tmp_name"]);
    $mime = $image["mime"] ?? "";
    $extensions = ["image/jpeg" => "jpg", "image/png" => "png", "image/webp" => "webp"];
    if (!isset($extensions[$mime])) {
        project_image_error("Use a JPG, PNG, or WebP image.");
    }

    $directory = PROJECT_IMAGE_DIRECTORY . "/" . (int)$projectId;
    if (!is_dir($directory) && !mkdir($directory, 0750, true) && !is_dir($directory)) {
        throw new RuntimeException("Unable to create the project image directory.");
    }
    $imageName = bin2hex(random_bytes(20)) . "." . $extensions[$mime];
    $imagePath = $directory . "/" . $imageName;
    if (!move_uploaded_file($file["tmp_name"], $imagePath)) {
        throw new RuntimeException("Unable to save the project image.");
    }

    $stmt = $pdo->prepare("SELECT image_path FROM project_images WHERE project_id = ?");
    $stmt->execute([$projectId]);
    $oldName = $stmt->fetchColumn();
    $stmt = $pdo->prepare("INSERT INTO project_images (project_id, image_path)
        VALUES (?, ?) ON DUPLICATE KEY UPDATE image_path = VALUES(image_path)");
    $stmt->execute([$projectId, $imageName]);
    if (is_string($oldName) && basename($oldName) === $oldName) {
        $oldPath = $directory . "/" . $oldName;
        if (is_file($oldPath)) unlink($oldPath);
    }

    http_response_code(204);
    exit;
} catch (Throwable $e) {
    error_log("Project image error: " . $e->getMessage());
    api_error("server_error", "Unable to load or save the project image.", 500);
}
