<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/settings-helpers.php";

/** @var string $projectId */
if ($_SERVER["REQUEST_METHOD"] === "PATCH") {
    require __DIR__ . "/update-settings.php";
    exit;
}
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {
    $member = require_project_member($pdo, $projectId);

    require_capability($member, "manage");
    project_prefixes_ensure_table($pdo);

    $settings = project_settings(
        $pdo,
        $projectId
    );

    if ($settings === null) {
        api_error(
            "not_found",
            "Project not found.",
            404
        );
    }

    json_response($settings);

} catch (Throwable $e) {
    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to retrieve project settings.",
        500
    );
}
