<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/password-reset-helpers.php";

/** @var string $token */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error(
        "method_not_allowed",
        "Method not allowed.",
        405
    );
}

header("Cache-Control: no-store");

try {
    $reset = password_reset_find(
        $pdo,
        $token
    );

    if ($reset === null) {
        password_reset_expired();
    }

    http_response_code(204);
    exit;

} catch (Throwable $e) {
    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to validate the reset link.",
        500
    );
}