<?php

require_once __DIR__ . "/../bootstrap.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    api_error("method_not_allowed", "This request method is not allowed.", 405);
}

if (!isset($_SESSION["user_id"])) {
    api_error("unauthorized", "You must be signed in.", 401);
}

// Clear all session variables.
$_SESSION = [];

// Delete the session cookie.
$params = session_get_cookie_params();

setcookie(session_name(), "", [
    "expires" => time() - 3600,
    "path" => $params["path"],
    "domain" => $params["domain"],
    "secure" => $params["secure"],
    "httponly" => $params["httponly"],
    "samesite" => $params["samesite"]
]);

// Destroy the session.
session_destroy();

// Return 204 No Content.
http_response_code(204);
exit;