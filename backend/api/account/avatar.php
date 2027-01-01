<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../config/storage.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}
if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

$avatar = $_FILES["avatar"] ?? null;
if (!is_array($avatar) || ($avatar["error"] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    api_error("validation", "Choose a profile photo.", 422, ["avatar" => "Choose a profile photo."]);
}
if (($avatar["size"] ?? 0) > 2 * 1024 * 1024) {
    api_error("validation", "Choose an image smaller than 2 MB.", 422, ["avatar" => "Choose an image smaller than 2 MB."]);
}

$image = @getimagesize($avatar["tmp_name"] ?? "");
$mime = $image["mime"] ?? "";
$extensions = ["image/jpeg" => "jpg", "image/png" => "png", "image/webp" => "webp"];
if (!isset($extensions[$mime])) {
    api_error("validation", "Use a JPG, PNG or WebP image.", 422, ["avatar" => "Use a JPG, PNG or WebP image."]);
}

try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS user_profile_photos (
        user_id INT NOT NULL,
        photo_path VARCHAR(255) NOT NULL,
        PRIMARY KEY (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci");

    if (!is_dir(PROFILE_PHOTO_DIRECTORY) && !mkdir(PROFILE_PHOTO_DIRECTORY, 0700, true) && !is_dir(PROFILE_PHOTO_DIRECTORY)) {
        throw new RuntimeException("Unable to create the profile photo directory.");
    }

    $photoName = bin2hex(random_bytes(20)) . "." . $extensions[$mime];
    $photoPath = PROFILE_PHOTO_DIRECTORY . "/" . $photoName;
    if (!move_uploaded_file($avatar["tmp_name"], $photoPath)) {
        throw new RuntimeException("Unable to store the profile photo.");
    }

    $stmt = $pdo->prepare("SELECT photo_path FROM user_profile_photos WHERE user_id = ?");
    $stmt->execute([$_SESSION["user_id"]]);
    $oldPhoto = $stmt->fetchColumn();

    $stmt = $pdo->prepare("INSERT INTO user_profile_photos (user_id, photo_path)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE photo_path = VALUES(photo_path)");
    $stmt->execute([$_SESSION["user_id"], $photoName]);

    if (is_string($oldPhoto) && basename($oldPhoto) === $oldPhoto) {
        $oldPath = PROFILE_PHOTO_DIRECTORY . "/" . $oldPhoto;
        if (is_file($oldPath)) unlink($oldPath);
    }

    http_response_code(204);
    exit;
} catch (Throwable $e) {
    if (isset($photoPath) && is_file($photoPath)) unlink($photoPath);
    error_log("Profile photo update error: " . $e->getMessage());
    api_error("server_error", "Unable to update your profile photo.", 500);
}
