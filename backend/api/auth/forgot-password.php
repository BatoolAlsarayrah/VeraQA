<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../../config/mail.php";
require_once __DIR__ . "/password-reset-helpers.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

$data = json_decode(
    file_get_contents("php://input"),
    true
);

$email = $data["email"] ?? null;

if (
    !is_string($email) ||
    !filter_var(trim($email), FILTER_VALIDATE_EMAIL)
) {
    api_error(
        "validation",
        "Please correct the highlighted fields.",
        422,
        [
            "email" => "Enter a valid email address."
        ]
    );
}

$email = strtolower(trim($email));

try {
    $stmt = $pdo->prepare("
        SELECT id, email
        FROM users
        WHERE email = ?
        LIMIT 1
    ");

    $stmt->execute([$email]);

    $user = $stmt->fetch();

    if ($user) {
        $token = password_reset_create(
            $pdo,
            $user["id"]
        );

        send_password_reset_email(
            $user["email"],
            $token
        );
    }

} catch (Throwable $e) {
    error_log(
        "Password reset request failed: "
        . $e->getMessage()
    );
}

// Identical response for registered and
// unregistered email addresses.
http_response_code(202);
exit;