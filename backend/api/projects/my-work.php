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

    if (
        !in_array("workspace", $member["capabilities"], true) &&
        !in_array("fix", $member["capabilities"], true)
    ) {
        api_error("forbidden", "You do not have permission to view assigned work.", 403);
    }

    $groups = workspace_my_work(
        $pdo,
        $projectId,
        $_SESSION["user_id"],
        $member["capabilities"]
    );
    json_response([
        "groups" => $groups
    ]);

} catch (Throwable $e) {
    error_log($e->getMessage());

    api_error(
        "server_error",
        "Unable to retrieve your work.",
        500
    );
}
