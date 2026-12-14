<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";

/** @var string $invitationId */

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

try {

    $stmt = $pdo->prepare(
        "UPDATE invitations i
         JOIN users u ON u.email = i.invited_email
         SET i.status = 'declined'
         WHERE i.public_id = ?
         AND u.id = ?
         AND i.status = 'pending'"
    );

    $stmt->execute([
        $invitationId,
        $_SESSION["user_id"]
    ]);

    if ($stmt->rowCount() === 0) {
        api_error("not_found", "Invitation not found.", 404);
    }

    http_response_code(204);
    exit;

} catch (Throwable $e) {

    error_log("Decline invitation error: " . $e->getMessage());

    api_error("server_error", "A server error occurred.", 500);
}