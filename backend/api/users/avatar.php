<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../config/storage.php";

/** @var string $avatarUserId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

header("Cache-Control: private, no-store");

try {
    $stmt = $pdo->prepare("SELECT photo_path FROM user_profile_photos WHERE user_id = ?");
    $stmt->execute([$avatarUserId]);
    $photoName = $stmt->fetchColumn();
    if (!is_string($photoName) || basename($photoName) !== $photoName) {
        http_response_code(404);
        exit;
    }

    $path = PROFILE_PHOTO_DIRECTORY . "/" . $photoName;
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
} catch (Throwable $e) {
    error_log("Profile photo error: " . $e->getMessage());
    http_response_code(404);
}
