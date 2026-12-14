<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";

/** @var string $notificationId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

try {

    $userId = $_SESSION["user_id"];

    // Verify that the notification belongs to the user.
    $stmt = $pdo->prepare(
        "SELECT id FROM notifications
         WHERE id = ?
         AND user_id = ?"
    );

    $stmt->execute([$notificationId, $userId]);

    if (!$stmt->fetch()) {
        api_error("not_found", "Notification not found.", 404);
    }

    // Mark the notification as read.
    $stmt = $pdo->prepare(
        "UPDATE notifications
         SET is_read = 1
         WHERE id = ?
         AND user_id = ?"
    );

    $stmt->execute([$notificationId, $userId]);

    http_response_code(204);
    exit;

} catch (Throwable $e) {

    error_log("Read notification error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}