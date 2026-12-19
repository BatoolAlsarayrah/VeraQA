<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/workspace-helpers.php";

/** @var string $projectId */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "manage");

    $person = $_GET["person"] ?? null;
    $type = $_GET["type"] ?? null;

    $allowedTypes = [
        "srs",
        "requirements",
        "scenarios",
        "test-cases",
        "runs",
        "defects",
        "invalid",
        "blocked",
        "ai"
    ];

    if ($person !== null && (
        !is_string($person) ||
        ($person !== "ai" && !ctype_digit($person))
    )) {
        api_error(
            "validation_error",
            "Invalid person filter.",
            422,
            ["person" => "Invalid person ID."]
        );
    }

    if ($type !== null && !in_array($type, $allowedTypes, true)) {
        api_error(
            "validation_error",
            "Invalid activity type.",
            422,
            ["type" => "Invalid activity type."]
        );
    }

    $items = workspace_activity(
        $pdo,
        $projectId,
        $person,
        $type,
        null
    );

    json_response(["items" => $items], 200);

} catch (Throwable $e) {
    error_log("Activity error: " . $e->getMessage());

    api_error(
        "server_error",
        "Unable to retrieve activity.",
        500
    );
}