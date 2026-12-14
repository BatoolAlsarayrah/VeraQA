<?php

require_once __DIR__ . "/../bootstrap.php";
require_once __DIR__ . "/../../config/database.php";
require_once __DIR__ . "/../permissions.php";
require_once __DIR__ . "/helpers.php";

/** @var string $projectId */
/** @var string $runNumber */

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    api_error("method_not_allowed", "Method not allowed.", 405);
}

try {

    $member = require_project_member($pdo, $projectId);

    require_capability($member, "workspace");

    $run = run_full(
        $pdo,
        $projectId,
        $runNumber
    );

    if ($run === null) {

        api_error(
            "not_found",
            "Test run not found.",
            404
        );
    }

    json_response($run);

} catch (Throwable $e) {

    error_log(
        "Test run detail error: " .
        $e->getMessage()
    );

    api_error(
        "server_error",
        "An unexpected error occurred.",
        500
    );
}