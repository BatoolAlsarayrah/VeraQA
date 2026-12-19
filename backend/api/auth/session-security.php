<?php

function auth_clear_session()
{
    $_SESSION = [];

    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();

        setcookie(session_name(), "", [
            "expires" => time() - 3600,
            "path" => $params["path"],
            "domain" => $params["domain"],
            "secure" => $params["secure"],
            "httponly" => $params["httponly"],
            "samesite" => $params["samesite"] ?? "Lax"
        ]);
    }

    session_destroy();
}

function auth_validate_session($pdo)
{
    if (!isset($_SESSION["user_id"])) {
        return;
    }

    $stmt = $pdo->prepare("
        SELECT session_version
        FROM users
        WHERE id = ?
    ");

    $stmt->execute([
        $_SESSION["user_id"]
    ]);

    $user = $stmt->fetch();

    if (
        !$user ||
        !isset($_SESSION["session_version"]) ||
        (int) $_SESSION["session_version"] !==
        (int) $user["session_version"]
    ) {
        auth_clear_session();
    }
}

function auth_valid_password($password)
{
    return is_string($password)
        && mb_strlen($password) >= 8
        && strlen($password) <= 72
        && strpos($password, "\0") === false
        && preg_match('/[0-9]/', $password);
}