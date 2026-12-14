<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__
    . "/notification-settings-helpers.php";

$method = $_SERVER["REQUEST_METHOD"];

if (!in_array($method, ["GET", "PUT"], true)) {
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

try {

    // GET: Retrieve notification preferences.
    if ($method === "GET") {
        $settings = notification_settings_get(
            $pdo,
            $userId
        );

        json_response([
            "email" => $settings
        ], 200);
    }

    // PUT: Update notification preferences.
    $data = json_decode(
        file_get_contents("php://input")
    );

    if (
        !is_object($data) ||
        !isset($data->email) ||
        !is_object($data->email)
    ) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            [
                "email" =>
                    "Provide email notification settings."
            ]
        );
    }

    $settings = notification_settings_defaults();

    $fields = [];

    foreach ($data->email as $key => $value) {

        // Reject unsupported notification types.
        if (!array_key_exists($key, $settings)) {
            $fields["email." . $key] =
                "Unknown notification type.";

            continue;
        }

        // Each preference must be a boolean.
        if (!is_bool($value)) {
            $fields["email." . $key] =
                "This setting must be true or false.";

            continue;
        }

        $settings[$key] = $value;
    }

    if (!empty($fields)) {
        api_error(
            "validation",
            "Please correct the highlighted fields.",
            422,
            $fields
        );
    }

    notification_settings_save(
        $pdo,
        $userId,
        $settings
    );

    json_response([
        "email" => $settings
    ], 200);

} catch (Throwable $e) {

    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to process notification settings.",
        500
    );
}