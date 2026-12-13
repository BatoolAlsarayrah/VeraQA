
<?php

require_once __DIR__ . "/response.php";

// Allow requests from the React development server only.
$allowedOrigin = "http://localhost:5173";

if (isset($_SERVER["HTTP_ORIGIN"]) &&
    $_SERVER["HTTP_ORIGIN"] === $allowedOrigin) {

    header("Access-Control-Allow-Origin: " . $allowedOrigin);
    header("Access-Control-Allow-Credentials: true");
    header("Vary: Origin");
}

header("Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE");
header("Access-Control-Allow-Headers: Content-Type");

// Handle browser preflight requests.
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

// Configure the session cookie.
session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
]);

// Start the PHP session.
session_start();
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/auth/session-security.php";

auth_validate_session($pdo);
