<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../auth/session-security.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

if (!isset($_SESSION["user_id"])) {
    api_error(
        "unauthorized",
        "You must be signed in.",
        401
    );
}

$userId = (int) $_SESSION["user_id"];

$data = json_decode(
    file_get_contents("php://input"),
    true
);

$current = $data["current"] ?? null;
$next = $data["next"] ?? null;

try {
    $pdo->beginTransaction();

    // Lock any existing password reset token first.
    $stmt = $pdo->prepare("
        SELECT id
        FROM password_reset_tokens
        WHERE user_id = ?
        FOR UPDATE
    ");

    $stmt->execute([$userId]);
    $stmt->fetch();

    // Retrieve and lock the user's account.
    $stmt = $pdo->prepare("
        SELECT password_hash, session_version
        FROM users
        WHERE id = ?
        FOR UPDATE
    ");

    $stmt->execute([$userId]);

    $user = $stmt->fetch();

    if (
        !$user ||
        (int) $user["session_version"] !==
        (int) $_SESSION["session_version"]
    ) {
        $pdo->rollBack();

        auth_clear_session();

        api_error(
            "unauthorized",
            "You must be signed in.",
            401
        );
    }

    $fields = [];

    // Verify the current password.
    if (
        !is_string($current) ||
        !password_verify(
            $current,
            $user["password_hash"]
        )
    ) {
        $fields["current"] =
            "That isn't your current password.";
    }

    // Validate the new password.
    if (!auth_valid_password($next)) {
        $fields["next"] =
            "Use at least 8 characters, "
            . "including a number, "
            . "and no more than 72 bytes.";
    }

    if (!empty($fields)) {
        $pdo->rollBack();

        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    // Hash the new password.
    $passwordHash = password_hash(
        $next,
        PASSWORD_DEFAULT
    );

    // Update the password and invalidate old sessions.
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

    // Invalidate outstanding password reset links.
    $stmt = $pdo->prepare("
        UPDATE password_reset_tokens
        SET used_at = NOW()
        WHERE user_id = ?
          AND used_at IS NULL
    ");

    $stmt->execute([$userId]);

    $pdo->commit();

    // Keep the current browser signed in.
    $_SESSION["session_version"] =
        (int) $user["session_version"] + 1;

    http_response_code(204);
    exit;

} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to change your password.",
        500
    );
}