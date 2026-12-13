<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/password-reset-helpers.php";
require_once __DIR__ . "/session-security.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

header("Cache-Control: no-store");

$data = json_decode(
    file_get_contents("php://input"),
    true
);

$token = $data["token"] ?? null;
$password = $data["password"] ?? null;

try {
    $pdo->beginTransaction();

    // Lock the token to prevent simultaneous use.
    $reset = password_reset_find(
        $pdo,
        $token,
        true
    );

    if ($reset === null) {
        $pdo->rollBack();

        password_reset_expired();
    }

    if (!auth_valid_password($password)) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "password" =>
                    "Use at least 8 characters, "
                    . "including a number, "
                    . "and no more than 72 bytes."
            ]
        );
    }

    $userId = (int) $reset["user_id"];

    $passwordHash = password_hash(
        $password,
        PASSWORD_DEFAULT
    );

    // Update the password and invalidate all sessions.
    $stmt = $pdo->prepare("
        UPDATE users
        SET password_hash = ?,
            session_version = session_version + 1
        WHERE id = ?
    ");

    $stmt->execute([
        $passwordHash,
        $userId
    ]);

    if ($stmt->rowCount() !== 1) {
        $pdo->rollBack();

        password_reset_expired();
    }

    // Consume the reset token.
    $stmt = $pdo->prepare("
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE id = ?
          AND used_at IS NULL
          AND expires_at > NOW()
    ");

    $stmt->execute([
        $reset["id"]
    ]);

    if ($stmt->rowCount() !== 1) {
        $pdo->rollBack();

        password_reset_expired();
    }

    $pdo->commit();

    // Immediately end this browser's session
    // if it belongs to the affected account.
    if (
        isset($_SESSION["user_id"]) &&
        (int) $_SESSION["user_id"] === $userId
    ) {
        auth_clear_session();
    }

    http_response_code(204);
    exit;

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to reset the password.",
        500
    );
}